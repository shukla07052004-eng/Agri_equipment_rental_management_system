import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { pool, query } from "@/lib/db";
import { notifyDemoUpdate } from "@/lib/notification";

export async function GET() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const worker =
    user.role === "staff"
      ? await query<{ worker_id: string }>(
          "SELECT worker_id FROM workers WHERE user_id=$1 OR phone=(SELECT phone FROM users WHERE id=$1) LIMIT 1",
          [user.id],
        )
      : null;
  const workerId = worker?.rows[0]?.worker_id;
  if (user.role === "staff" && !workerId) return NextResponse.json([]);
  const result = await query(
    `SELECT j.*,b.booking_no,b.farmer_id,b.equipment_id,b.total_amount,b.rate_unit,b.unit_rate,b.quantity,b.deposit_amount,b.start_date,b.start_time,
    e.name equipment_name,e.category,e.engine_hours,e.service_due_hours,f.village,f.farm_name,f.phone farmer_phone,COALESCE(u.full_name,f.farm_name) farmer_name,w.worker_name
    FROM jobs j JOIN bookings b ON b.id=j.booking_id JOIN equipment e ON e.id=b.equipment_id JOIN farmers f ON f.id=b.farmer_id
    LEFT JOIN users u ON u.id=f.user_id LEFT JOIN workers w ON w.worker_id=j.operator_id
    ${workerId ? "WHERE j.operator_id=$1" : user.role === "farmer" ? "WHERE b.farmer_id=$1" : ""}
    ORDER BY CASE WHEN j.status='assigned' THEN 0 ELSE 1 END,j.created_at DESC`,
    workerId ? [workerId] : user.role === "farmer" ? [user.farmer_id] : [],
  );
  return NextResponse.json(result.rows);
}

export async function PATCH(request: Request) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const body = await request.json().catch(() => null);
  const action = String(body?.action ?? "");
  const jobId = Number(body?.jobId);
  if (!jobId) return NextResponse.json({ error: "Choose a job." }, { status: 400 });
  if (action === "confirm") {
    const confirmed = await query(
      `UPDATE jobs j SET farmer_confirmed=TRUE,farmer_confirmed_at=NOW()
       FROM bookings b WHERE j.booking_id=b.id AND j.id=$1 AND b.farmer_id=$2 AND j.status='completed'
       AND NOT COALESCE(j.farmer_confirmed,FALSE) RETURNING j.id,b.booking_no`,
      [jobId, user.farmer_id],
    );
    if (!confirmed.rowCount)
      return NextResponse.json({ error: "Job is unavailable or already confirmed." }, { status: 403 });
    const whatsapp = await notifyDemoUpdate(`Dharti job ${confirmed.rows[0].booking_no}: completion confirmed by farmer.`);
    return NextResponse.json({ ok: true, ...whatsapp });
  }
  if (user.role === "farmer")
    return NextResponse.json({ error: "Operator access required." }, { status: 403 });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const found = await client.query(
      `SELECT j.*,b.id booking_id,b.booking_no,b.farmer_id,b.equipment_id,b.rate_unit,b.unit_rate,b.quantity,b.total_amount,b.start_date,b.end_date,b.field_id,
      e.name equipment_name,e.category,e.engine_hours,e.service_due_hours,f.user_id farmer_user_id,f.village,b.deposit_amount,w.salary operator_salary
      FROM jobs j JOIN bookings b ON b.id=j.booking_id JOIN equipment e ON e.id=b.equipment_id JOIN farmers f ON f.id=b.farmer_id
      LEFT JOIN workers w ON w.worker_id=j.operator_id
      WHERE j.id=$1 FOR UPDATE OF j,b,e`,
      [jobId],
    );
    const job = found.rows[0];
    if (!job) throw new Error("Job not found.");
    if (action === "start") {
      const meter = Number(body.meter);
      if (!Number.isFinite(meter) || meter < Number(job.engine_hours))
        throw new Error(`Meter reading must be at least ${job.engine_hours} hours.`);
      await client.query("UPDATE jobs SET status='in_progress',started_at=NOW(),start_meter=$2 WHERE id=$1", [
        jobId,
        meter,
      ]);
      await client.query("UPDATE equipment SET engine_hours=$2,status='working' WHERE id=$1", [
        job.equipment_id,
        meter,
      ]);
    } else if (action === "complete") {
      const endMeter = Number(body.endMeter);
      const area = Number(body.areaAcres);
      if (job.start_meter == null || !Number.isFinite(endMeter) || endMeter < Number(job.start_meter))
        throw new Error("Record a valid end meter reading after starting the job.");
      if (!Number.isFinite(area) || area <= 0) throw new Error("Enter the completed area in acres.");
      const hours = endMeter - Number(job.start_meter);
      const bill =
        job.rate_unit === "acre"
          ? area * Number(job.unit_rate)
          : job.rate_unit === "hour"
            ? hours * Number(job.unit_rate)
            : Number(job.total_amount);
      const hourlyPay = Number(body.operatorHourlyRate || Number(job.operator_salary || 0) / 208);
      await client.query(
        `UPDATE jobs SET status='completed',completed_at=NOW(),end_meter=$2,area_acres=$3,photo_url=$4,completion_notes=$5,operator_pay=$6
        WHERE id=$1`,
        [
          jobId,
          endMeter,
          area,
          String(body.photoUrl ?? ""),
          String(body.notes ?? "").slice(0, 1000),
          hourlyPay * hours,
        ],
      );
      await client.query(
        "UPDATE bookings SET status='completed',total_amount=$2,invoice_no=COALESCE(invoice_no,$3) WHERE id=$1",
        [job.booking_id, bill, `INV-${job.booking_no}`],
      );
      await client.query(
        "UPDATE equipment SET engine_hours=$2,status=CASE WHEN $2 >= service_due_hours THEN 'maintenance' ELSE 'available' END WHERE id=$1",
        [job.equipment_id, endMeter],
      );
      if (endMeter >= Number(job.service_due_hours)) {
        await client.query(
          "INSERT INTO maintenance (equipment_id,summary,scheduled_date,status) SELECT $1,$2,CURRENT_DATE,'due' WHERE NOT EXISTS (SELECT 1 FROM maintenance WHERE equipment_id=$1 AND status IN ('due','scheduled'))",
          [job.equipment_id, `Service due at ${endMeter} engine hours`],
        );
      }
      if (job.farmer_user_id)
        await client.query(
          "INSERT INTO notifications (user_id,farmer_id,title,message,kind) VALUES ($1,$2,$3,$4,'job')",
          [
            job.farmer_user_id,
            job.farmer_id,
            "Field job completed",
            `${job.equipment_name} job ${job.booking_no} is ready for your confirmation. Bill: ₹${Math.round(bill).toLocaleString("en-IN")} (GST not charged).`,
          ],
        );
      if (/combine/i.test(job.category) && !job.follow_up_booking_id) {
        const reaper = await client.query<{ id: string; acre_rate: string }>(
          "SELECT id,acre_rate FROM equipment WHERE category ILIKE '%reaper%' ORDER BY id LIMIT 1",
        );
        if (reaper.rows[0]) {
          const next = await client.query<{ id: string }>(
            `INSERT INTO bookings (booking_no,farmer_id,equipment_id,field_id,start_date,end_date,status,notes,source,rate_unit,quantity,unit_rate,total_amount)
            VALUES ($1,$2,$3,$4,$5,$5,'pending',$6,'staff_entry','acre',$7,$8,$7::numeric*$8::numeric) RETURNING id`,
            [
              `SR-${Date.now().toString().slice(-8)}`,
              job.farmer_id,
              reaper.rows[0].id,
              job.field_id,
              job.end_date,
              `Follow-up straw reaper after ${job.booking_no}`,
              area,
              reaper.rows[0].acre_rate,
            ],
          );
          await client.query("UPDATE jobs SET follow_up_booking_id=$2 WHERE id=$1", [jobId, next.rows[0].id]);
        }
      }
    } else if (action === "return-tool") {
      if (!/tool|pump|sprayer/i.test(job.category))
        throw new Error("Only small tools use the return and deposit flow.");
      const returned = new Date(String(body.returnedAt || new Date().toISOString()));
      const endDate =
        job.end_date instanceof Date
          ? job.end_date.toISOString().slice(0, 10)
          : String(job.end_date).slice(0, 10);
      const due = new Date(`${endDate}T23:59:59.999Z`);
      if (Number.isNaN(returned.valueOf()) || Number.isNaN(due.valueOf()))
        throw new Error("Choose a valid tool return date.");
      const lateDays = Math.max(0, Math.ceil((returned.valueOf() - due.valueOf()) / 86400000));
      const damageAmount = Number(body.damageFee || 0);
      const lateRate = Number(body.lateRate || job.unit_rate);
      if (!Number.isFinite(damageAmount) || damageAmount < 0 || !Number.isFinite(lateRate) || lateRate < 0)
        throw new Error("Enter valid damage and late-fee amounts.");
      const damage = damageAmount;
      const lateFee = lateDays * lateRate;
      const refund = Math.max(0, Number(job.deposit_amount) - damage);
      await client.query(
        "UPDATE bookings SET status='completed',returned_at=$2,return_condition=$3,late_days=$4,late_fee=$5,damage_fee=$6,deposit_refund=$7,total_amount=total_amount+$5+$6 WHERE id=$1",
        [
          job.booking_id,
          returned,
          String(body.condition ?? "").slice(0, 500),
          lateDays,
          lateFee,
          damage,
          refund,
        ],
      );
      await client.query(
        "UPDATE jobs SET status='completed',completed_at=$2,completion_notes=$3 WHERE id=$1",
        [jobId, returned, String(body.condition ?? "").slice(0, 500)],
      );
      await client.query(
        "UPDATE equipment SET status=CASE WHEN engine_hours >= service_due_hours THEN 'maintenance' ELSE 'available' END WHERE id=$1",
        [job.equipment_id],
      );
      if (job.farmer_user_id)
        await client.query(
          "INSERT INTO notifications (user_id,farmer_id,title,message,kind) VALUES ($1,$2,'Tool returned', $3,'bill')",
          [
            job.farmer_user_id,
            job.farmer_id,
            `${lateDays} late day(s), ₹${Math.round(lateFee)} late fee, ₹${Math.round(damage)} damage deduction and ₹${Math.round(refund)} deposit refund.`,
          ],
        );
    } else throw new Error("Choose start, complete or return-tool.");
    await client.query("COMMIT");
    const changed = job.status !== (action === "start" ? "in_progress" : "completed");
    const whatsapp = changed
      ? await notifyDemoUpdate(
          `Dharti booking ${job.booking_no}: ${action === "start" ? "job started" : action === "return-tool" ? "tool returned" : "job completed"}. Equipment: ${job.equipment_name}.`,
        )
      : {};
    return NextResponse.json({ ok: true, ...whatsapp });
  } catch (error) {
    await client.query("ROLLBACK");
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not update job." },
      { status: 400 },
    );
  } finally {
    client.release();
  }
}
