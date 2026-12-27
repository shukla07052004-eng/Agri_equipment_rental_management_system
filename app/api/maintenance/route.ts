import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { pool, query } from "@/lib/db";
import { notifyDemoUpdate } from "@/lib/notification";

export async function GET() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const result =
    await query(`SELECT m.*,e.name equipment_name,e.engine_hours,e.service_due_hours,p.name part_name
    FROM maintenance m JOIN equipment e ON e.id=m.equipment_id LEFT JOIN spare_parts p ON p.id=m.part_id
    ORDER BY (m.status='due') DESC,m.scheduled_date DESC`);
  return NextResponse.json(result.rows);
}

export async function POST(request: Request) {
  const user = await getSession();
  if (!user || user.role === "farmer")
    return NextResponse.json({ error: "Staff access required." }, { status: 403 });
  const body = await request.json().catch(() => null);
  const equipmentId = Number(body?.equipmentId);
  const summary = String(body?.summary ?? "").trim();
  const scheduledDate = String(body?.scheduledDate ?? "");
  const breakdown = Boolean(body?.breakdown);
  if (!equipmentId || !summary || !/^\d{4}-\d{2}-\d{2}$/.test(scheduledDate))
    return NextResponse.json({ error: "Choose a machine, repair task and date." }, { status: 400 });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const equipment = await client.query(
      "SELECT name,service_due_hours FROM equipment WHERE id=$1 FOR UPDATE",
      [equipmentId],
    );
    if (!equipment.rows[0]) throw new Error("Machine not found.");
    const created = await client.query(
      `INSERT INTO maintenance (equipment_id,summary,scheduled_date,cost,status,engine_hours_due,mechanic,part_id)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
      [
        equipmentId,
        summary,
        scheduledDate,
        Number(body.cost || 0),
        breakdown ? "due" : "scheduled",
        body.engineHoursDue || equipment.rows[0].service_due_hours,
        String(body.mechanic ?? "").trim(),
        body.partId || null,
      ],
    );
    if (breakdown) {
      await client.query("UPDATE equipment SET status='maintenance' WHERE id=$1", [equipmentId]);
      const waiting = await client.query<{ farmer_id: string; user_id: string | null; booking_no: string }>(
        `SELECT b.farmer_id,f.user_id,b.booking_no FROM bookings b JOIN farmers f ON f.id=b.farmer_id WHERE b.equipment_id=$1 AND b.status IN ('pending','confirmed') AND b.start_date>=CURRENT_DATE`,
        [equipmentId],
      );
      for (const booking of waiting.rows)
        await client.query(
          "INSERT INTO notifications (user_id,farmer_id,title,message,kind) VALUES ($1,$2,'Machine breakdown', $3,'maintenance')",
          [
            booking.user_id,
            booking.farmer_id,
            `Machine ${equipment.rows[0].name} is under repair. Booking ${booking.booking_no} needs a new schedule. Staff will contact you.`,
          ],
        );
      await client.query(
        "UPDATE jobs SET status='cancelled' WHERE booking_id IN (SELECT id FROM bookings WHERE equipment_id=$1 AND status='confirmed' AND start_date>=CURRENT_DATE)",
        [equipmentId],
      );
      await client.query(
        "UPDATE bookings SET status='pending',operator_id=NULL WHERE equipment_id=$1 AND status='confirmed' AND start_date>=CURRENT_DATE",
        [equipmentId],
      );
    }
    await client.query("COMMIT");
    const whatsapp = await notifyDemoUpdate(
      `Dharti: ${equipment.rows[0].name} ${breakdown ? "reported as broken down" : "maintenance scheduled"} for ${scheduledDate}.`,
    );
    return NextResponse.json({ id: created.rows[0].id, ...whatsapp }, { status: 201 });
  } catch (error) {
    await client.query("ROLLBACK");
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not schedule maintenance." },
      { status: 400 },
    );
  } finally {
    client.release();
  }
}

export async function PATCH(request: Request) {
  const user = await getSession();
  if (!user || user.role === "farmer")
    return NextResponse.json({ error: "Staff access required." }, { status: 403 });
  const body = await request.json().catch(() => null);
  const id = Number(body?.id);
  if (!id) return NextResponse.json({ error: "Choose a maintenance record." }, { status: 400 });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const task = await client.query(
      "SELECT m.equipment_id,m.part_id,e.name,e.engine_hours,e.service_interval_hours FROM maintenance m JOIN equipment e ON e.id=m.equipment_id WHERE m.id=$1 FOR UPDATE OF m,e",
      [id],
    );
    if (!task.rows[0]) throw new Error("Maintenance record not found.");
    if (body.action === "complete") {
      const {
        equipment_id: equipmentId,
        engine_hours: hours,
        service_interval_hours: interval,
      } = task.rows[0];
      const partId = body.partId || task.rows[0].part_id;
      if (partId) {
        const used = await client.query(
          "UPDATE spare_parts SET quantity=quantity-$2 WHERE id=$1 AND quantity >= $2 RETURNING id",
          [partId, Math.max(1, Number(body.partQuantity || 1))],
        );
        if (!used.rowCount) throw new Error("There is not enough of that spare part.");
        await client.query("INSERT INTO part_usage (part_id,maintenance_id,quantity) VALUES ($1,$2,$3)", [
          partId,
          id,
          Math.max(1, Number(body.partQuantity || 1)),
        ]);
      }
      await client.query(
        "UPDATE maintenance SET status='completed',completed_date=CURRENT_DATE,cost=$2,part_id=COALESCE($3,part_id) WHERE id=$1",
        [id, Number(body.cost || 0), partId || null],
      );
      await client.query("UPDATE equipment SET service_due_hours=$2,status='available' WHERE id=$1", [
        equipmentId,
        Number(hours) + Number(interval),
      ]);
    } else if (body.action === "breakdown") {
      await client.query("UPDATE maintenance SET status='due' WHERE id=$1", [id]);
      await client.query("UPDATE equipment SET status='maintenance' WHERE id=$1", [
        task.rows[0].equipment_id,
      ]);
    } else throw new Error("Choose complete or breakdown.");
    await client.query("COMMIT");
    const whatsapp = await notifyDemoUpdate(
      `Dharti: ${task.rows[0].name} maintenance ${body.action === "complete" ? "completed" : "marked as breakdown"}.`,
    );
    return NextResponse.json({ ok: true, ...whatsapp });
  } catch (error) {
    await client.query("ROLLBACK");
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not update service." },
      { status: 400 },
    );
  } finally {
    client.release();
  }
}
