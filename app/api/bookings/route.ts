import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { pool, query } from "@/lib/db";

export async function GET() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const values = user.role === "farmer" ? [user.farmer_id] : [];
  const filter = user.role === "farmer" ? "WHERE b.farmer_id=$1" : "";
  const result = await query(`SELECT b.*,e.name equipment_name,e.category,u.full_name farmer_name,f.farm_name,f.village,f.phone farmer_phone,w.worker_name,
    COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.booking_id=b.id),0) paid_amount,
    GREATEST(0,b.total_amount-COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.booking_id=b.id),0)) outstanding
    FROM bookings b JOIN equipment e ON e.id=b.equipment_id JOIN farmers f ON f.id=b.farmer_id
    LEFT JOIN users u ON u.id=f.user_id LEFT JOIN workers w ON w.worker_id=b.operator_id ${filter}
    ORDER BY CASE WHEN b.status='pending' THEN 0 ELSE 1 END,b.queue_no,b.start_date DESC`, values);
  return NextResponse.json(result.rows);
}

export async function POST(request: Request) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid booking details." }, { status: 400 });
  const equipmentId = Number(body.equipmentId);
  const farmerIds = user.role === "farmer" ? [Number(user.farmer_id)] : Array.isArray(body.farmerIds) ? body.farmerIds.map(Number).filter((id: number) => Number.isInteger(id) && id > 0) : [Number(body.farmerId)].filter(id => Number.isInteger(id) && id > 0);
  const start = String(body.startDate ?? "");
  const end = String(body.endDate ?? start);
  const source = ["web", "phone", "missed_call", "staff_entry"].includes(String(body.source)) ? String(body.source) : user.role === "farmer" ? "web" : "staff_entry";
  if (!equipmentId || !farmerIds.length || !/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end) || end < start) {
    return NextResponse.json({ error: "Choose at least one farmer, a machine and valid dates." }, { status: 400 });
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const machine = await client.query<{ category: string; status: string; daily_rate: string; hourly_rate: string; acre_rate: string; deposit_amount: string }>(
      "SELECT category,status,daily_rate,hourly_rate,acre_rate,deposit_amount FROM equipment WHERE id=$1 FOR UPDATE", [equipmentId]);
    if (!machine.rows[0] || !["available", "working"].includes(machine.rows[0].status)) throw new Error("That machine is under maintenance or unavailable.");
    const equipment = machine.rows[0];
    const unit = String(body.rateUnit ?? (/tool|pump|sprayer/i.test(equipment.category) ? "day" : /tractor|rotavator/i.test(equipment.category) ? "hour" : "acre"));
    if (!["hour", "acre", "day"].includes(unit)) throw new Error("Choose hours, acres or days as the rental unit.");
    const defaultRate = unit === "hour" ? Number(equipment.hourly_rate) : unit === "acre" ? Number(equipment.acre_rate) : Number(equipment.daily_rate);
    const rate = Number(body.agreedRate || defaultRate);
    const quantity = unit === "hour" ? Number(body.hours || body.quantity) : unit === "acre" ? Number(body.areaAcres || body.quantity) : Math.max(1, Math.floor((Date.parse(end) - Date.parse(start)) / 86400000) + 1);
    if (!Number.isFinite(rate) || rate < 0 || !Number.isFinite(quantity) || quantity <= 0) throw new Error("Enter a valid rental amount.");
    if (farmerIds.length === 1 && String(body.fieldId ?? "")) {
      const owned = await client.query("SELECT 1 FROM fields WHERE id=$1 AND farmer_id=$2", [body.fieldId, farmerIds[0]]);
      if (!owned.rowCount) throw new Error("Choose one of your saved fields.");
    }
    const tools = /tool|pump|sprayer/i.test(equipment.category);
    const total = rate * quantity;
    const bookingNo = `DH-${Date.now().toString().slice(-8)}-${Math.floor(Math.random() * 90 + 10)}`;
    const result = [];
    for (let index = 0; index < farmerIds.length; index++) {
      const row = await client.query(`INSERT INTO bookings
        (booking_no,farmer_id,equipment_id,field_id,start_date,end_date,total_amount,notes,source,group_name,rate_unit,quantity,unit_rate,start_time,duration_hours,deposit_amount)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING *`, [`${bookingNo}-${index + 1}`, farmerIds[index], equipmentId, farmerIds.length === 1 ? body.fieldId || null : null, start, end, total, String(body.notes ?? "").slice(0, 1000), source, String(body.groupName ?? "").trim(), unit, quantity, rate, String(body.startTime ?? "06:00"), Number(body.durationHours || Math.max(1, quantity)), tools ? Number(body.depositAmount ?? equipment.deposit_amount) : 0]);
      result.push(row.rows[0]);
    }
    await client.query("COMMIT");
    return NextResponse.json(result.length === 1 ? result[0] : result, { status: 201 });
  } catch (error) {
    await client.query("ROLLBACK");
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not create booking." }, { status: 409 });
  } finally {
    client.release();
  }
}

export async function PATCH(request: Request) {
  const user = await getSession();
  if (!user || user.role === "farmer") return NextResponse.json({ error: "Staff access required." }, { status: 403 });
  const body = await request.json().catch(() => null);
  const bookingId = Number(body?.bookingId);
  const equipmentId = Number(body?.equipmentId) || 0;
  const operatorId = Number(body?.operatorId) || null;
  const travelMinutes = Math.max(0, Math.min(240, Number(body?.travelMinutes || 0)));
  if (!bookingId) return NextResponse.json({ error: "Choose a booking." }, { status: 400 });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const locked = await client.query("SELECT b.*,e.category FROM bookings b JOIN equipment e ON e.id=b.equipment_id WHERE b.id=$1 FOR UPDATE OF b", [bookingId]);
    const booking = locked.rows[0];
    if (!booking || !["pending", "confirmed"].includes(booking.status)) throw new Error("That request is no longer waiting to be scheduled.");
    const isTool = /tool|pump|sprayer/i.test(booking.category);
    if (!operatorId && !isTool) throw new Error("Assign an operator to field equipment.");
    const assignedEquipment = equipmentId || Number(booking.equipment_id);
    const machine = await client.query("SELECT category,status FROM equipment WHERE id=$1 FOR UPDATE", [assignedEquipment]);
    if (!machine.rows[0] || !["available", "working"].includes(machine.rows[0].status)) throw new Error("That machine is under maintenance; choose another machine.");
    if (machine.rows[0].category !== booking.category) throw new Error("Reassign this request to the same machine category.");
    const earlier = await client.query("SELECT booking_no FROM bookings WHERE equipment_id=$1 AND status='pending' AND queue_no<$2 AND start_date<=$4 AND end_date>=$3 ORDER BY queue_no LIMIT 1", [assignedEquipment, booking.queue_no, booking.start_date, booking.end_date]);
    if (earlier.rowCount) throw new Error(`Serve earlier queue request ${earlier.rows[0].booking_no} first.`);
    const startAt = `${body.startDate || booking.start_date} ${body.startTime || booking.start_time}`;
    const duration = Number(body.durationHours || booking.duration_hours || 8);
    const clash = await client.query(`SELECT booking_no FROM bookings WHERE id<>$1 AND status IN ('confirmed','active','in_progress') AND (equipment_id=$2 OR ($3::bigint IS NOT NULL AND operator_id=$3))
      AND ($4::timestamp - $6 * interval '1 minute' < start_date + start_time + (duration_hours + travel_minutes / 60.0) * interval '1 hour')
      AND (start_date + start_time - travel_minutes * interval '1 minute' < $4::timestamp + ($5 + $6 / 60.0) * interval '1 hour') LIMIT 1`, [bookingId, assignedEquipment, operatorId, startAt, duration, travelMinutes]);
    if (clash.rowCount) throw new Error(`Schedule conflict with ${clash.rows[0].booking_no}, including travel buffer.`);
    if (operatorId) {
      const worker = await client.query("SELECT 1 FROM workers WHERE worker_id=$1", [operatorId]);
      if (!worker.rowCount) throw new Error("Choose an existing operator.");
    }
    await client.query("UPDATE bookings SET equipment_id=$2,operator_id=$3,status='confirmed',start_date=$4,start_time=$5,duration_hours=$6,travel_minutes=$7,checkout_condition=$8 WHERE id=$1", [bookingId, assignedEquipment, operatorId, body.startDate || booking.start_date, body.startTime || booking.start_time, duration, travelMinutes, String(body.checkoutCondition ?? "").slice(0, 500)]);
    await client.query("INSERT INTO jobs (booking_id,operator_id,status) VALUES ($1,$2,'assigned') ON CONFLICT (booking_id) DO UPDATE SET operator_id=EXCLUDED.operator_id,status='assigned'", [bookingId, operatorId]);
    await client.query("COMMIT");
    return NextResponse.json({ ok: true });
  } catch (error) {
    await client.query("ROLLBACK");
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not schedule booking." }, { status: 409 });
  } finally {
    client.release();
  }
}
