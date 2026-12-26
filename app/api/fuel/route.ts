import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { pool, query } from "@/lib/db";

export async function GET() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  return NextResponse.json(
    (
      await query(
        `SELECT f.*,e.name equipment_name,w.worker_name,b.booking_no FROM fuel_logs f JOIN equipment e ON e.id=f.equipment_id LEFT JOIN jobs j ON j.id=f.job_id LEFT JOIN bookings b ON b.id=j.booking_id LEFT JOIN workers w ON w.worker_id=f.worker_id ORDER BY f.logged_at DESC LIMIT 50`,
      )
    ).rows,
  );
}

export async function POST(request: Request) {
  const user = await getSession();
  if (!user || user.role === "farmer")
    return NextResponse.json({ error: "Operator access required." }, { status: 403 });
  const body = await request.json().catch(() => null);
  const equipmentId = Number(body?.equipmentId);
  const litres = Number(body?.litres);
  const amount = Number(body?.amount);
  if (!equipmentId || !Number.isFinite(litres) || litres <= 0 || !Number.isFinite(amount) || amount < 0)
    return NextResponse.json(
      { error: "Choose a machine and enter litres and total diesel cost." },
      { status: 400 },
    );
  const worker = await query<{ worker_id: string }>(
    "SELECT worker_id FROM workers WHERE user_id=$1 OR phone=(SELECT phone FROM users WHERE id=$1) LIMIT 1",
    [user.id],
  );
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      "INSERT INTO fuel_logs (equipment_id,job_id,worker_id,litres,amount,meter_hours,note) VALUES ($1,$2,$3,$4,$5,$6,$7)",
      [
        equipmentId,
        body.jobId || null,
        worker.rows[0]?.worker_id || null,
        litres,
        amount,
        body.meterHours || null,
        String(body.note ?? "").slice(0, 400),
      ],
    );
    if (body.meterHours)
      await client.query("UPDATE equipment SET engine_hours=GREATEST(engine_hours,$2) WHERE id=$1", [
        equipmentId,
        Number(body.meterHours),
      ]);
    await client.query("COMMIT");
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    await client.query("ROLLBACK");
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not record diesel." },
      { status: 400 },
    );
  } finally {
    client.release();
  }
}
