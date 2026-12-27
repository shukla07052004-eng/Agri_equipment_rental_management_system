import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { pool, query } from "@/lib/db";
import { notifyDemoUpdate } from "@/lib/notification";

export async function GET() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const filter = user.role === "farmer" ? "AND b.farmer_id=$1" : "";
  const result = await query(
    `SELECT b.id,b.booking_no,b.invoice_no,b.start_date,b.total_amount,b.late_fee,b.damage_fee,b.deposit_amount,b.deposit_refund,b.quantity,b.rate_unit,b.unit_rate,
    COALESCE(p.paid,0) paid,GREATEST(0,b.total_amount-COALESCE(p.paid,0)) outstanding,
    f.village,COALESCE(u.full_name,f.farm_name) farmer_name,e.name equipment_name,j.area_acres,j.start_meter,j.end_meter
    FROM bookings b JOIN farmers f ON f.id=b.farmer_id JOIN equipment e ON e.id=b.equipment_id LEFT JOIN users u ON u.id=f.user_id
    LEFT JOIN (SELECT booking_id,SUM(amount) paid FROM payments GROUP BY booking_id) p ON p.booking_id=b.id LEFT JOIN jobs j ON j.booking_id=b.id
    WHERE b.status='completed' ${filter} ORDER BY outstanding DESC,b.start_date DESC`,
    user.role === "farmer" ? [user.farmer_id] : [],
  );
  return NextResponse.json(result.rows);
}

export async function POST(request: Request) {
  const user = await getSession();
  if (!user || user.role === "farmer")
    return NextResponse.json({ error: "Staff access required." }, { status: 403 });
  const body = await request.json().catch(() => null);
  const bookingId = Number(body?.bookingId);
  const amount = Number(body?.amount);
  const method = String(body?.method ?? "cash").toLowerCase();
  if (!bookingId || !Number.isFinite(amount) || amount <= 0 || !["cash", "upi"].includes(method))
    return NextResponse.json(
      { error: "Enter a bill, positive amount, and cash or UPI method." },
      { status: 400 },
    );
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const booking = await client.query(
      `SELECT b.booking_no,b.total_amount,b.status,b.farmer_id,f.user_id FROM bookings b JOIN farmers f ON f.id=b.farmer_id WHERE b.id=$1 FOR UPDATE OF b`,
      [bookingId],
    );
    if (!booking.rows[0]) throw new Error("Bill not found.");
    if (booking.rows[0].status !== "completed")
      throw new Error("Payments can be collected after the job is completed and invoiced.");
    const total = await client.query(
      "SELECT COALESCE(SUM(amount),0) paid FROM payments WHERE booking_id=$1",
      [bookingId],
    );
    const outstanding = Number(booking.rows[0].total_amount) - Number(total.rows[0].paid);
    if (amount > outstanding)
      throw new Error(`Receipt cannot exceed the outstanding ${Math.max(0, outstanding).toFixed(2)}.`);
    await client.query("INSERT INTO payments (booking_id,amount,method,note) VALUES ($1,$2,$3,$4)", [
      bookingId,
      amount,
      method,
      String(body.note ?? "").slice(0, 300),
    ]);
    await client.query("UPDATE bookings SET reminder_sent_at=NULL WHERE id=$1", [bookingId]);
    await client.query("COMMIT");
    const whatsapp = await notifyDemoUpdate(
      `Dharti payment recorded for ${booking.rows[0].booking_no}: ₹${amount} via ${method}. Balance: ₹${outstanding - amount}.`,
    );
    return NextResponse.json({ ok: true, ...whatsapp });
  } catch (error) {
    await client.query("ROLLBACK");
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not record payment." },
      { status: 400 },
    );
  } finally {
    client.release();
  }
}
