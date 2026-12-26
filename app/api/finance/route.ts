import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { pool, query } from "@/lib/db";

export async function GET() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  if (user.role === "farmer") return NextResponse.json({ error: "Owner access required." }, { status: 403 });
  const [expenses, subsidies, workers] = await Promise.all([
    query(
      "SELECT x.*,e.name equipment_name FROM expenses x LEFT JOIN equipment e ON e.id=x.equipment_id ORDER BY expense_date DESC,id DESC LIMIT 40",
    ),
    query(
      "SELECT s.*,e.name equipment_name FROM subsidy_claims s LEFT JOIN equipment e ON e.id=s.equipment_id ORDER BY created_at DESC",
    ),
    query(`SELECT w.worker_id,w.worker_name,w.role,w.salary,w.paid,w.advance,
      COALESCE((SELECT SUM(j.operator_pay) FROM jobs j WHERE j.operator_id=w.worker_id),0) earned,
      COALESCE((SELECT SUM(p.amount) FROM operator_payments p WHERE p.worker_id=w.worker_id),0) paid_amount
      FROM workers w ORDER BY w.worker_name`),
  ]);
  return NextResponse.json({ expenses: expenses.rows, subsidies: subsidies.rows, workers: workers.rows });
}

export async function POST(request: Request) {
  const user = await getSession();
  if (!user || user.role === "farmer")
    return NextResponse.json({ error: "Owner or staff access required." }, { status: 403 });
  const body = await request.json().catch(() => null);
  const action = String(body?.action ?? "expense");
  if (action === "expense") {
    const category = String(body.category ?? "").trim();
    const amount = Number(body.amount);
    if (!category || !Number.isFinite(amount) || amount < 0)
      return NextResponse.json({ error: "Enter an expense type and valid amount." }, { status: 400 });
    await query(
      "INSERT INTO expenses (equipment_id,category,amount,expense_date,note) VALUES ($1,$2,$3,$4,$5)",
      [
        body.equipmentId || null,
        category,
        amount,
        body.date || new Date().toISOString().slice(0, 10),
        String(body.note ?? "").slice(0, 500),
      ],
    );
  } else if (action === "operator-payment") {
    const workerId = Number(body.workerId);
    const amount = Number(body.amount);
    if (!workerId || !Number.isFinite(amount) || amount <= 0)
      return NextResponse.json({ error: "Choose an operator and positive payment amount." }, { status: 400 });
    const balance = await query<{ earned: string; paid: string }>(
      `SELECT COALESCE((SELECT SUM(operator_pay) FROM jobs WHERE operator_id=$1),0) earned,COALESCE((SELECT SUM(amount) FROM operator_payments WHERE worker_id=$1),0) paid`,
      [workerId],
    );
    if (amount > Number(balance.rows[0].earned) - Number(balance.rows[0].paid))
      return NextResponse.json({ error: "Operator payment exceeds earned job pay." }, { status: 400 });
    await query("INSERT INTO operator_payments (worker_id,job_id,amount,note) VALUES ($1,$2,$3,$4)", [
      workerId,
      body.jobId || null,
      amount,
      String(body.note ?? "Hours worked").slice(0, 300),
    ]);
  } else if (action === "subsidy") {
    const title = String(body.title ?? "").trim();
    const purchase = Number(body.purchaseAmount);
    const percent = Number(body.percent || 40);
    if (!title || !Number.isFinite(purchase) || purchase <= 0 || percent < 0 || percent > 100)
      return NextResponse.json(
        { error: "Enter the purchase and a valid subsidy percentage." },
        { status: 400 },
      );
    await query(
      "INSERT INTO subsidy_claims (equipment_id,title,purchase_amount,subsidy_percent,claim_amount,status,note) VALUES ($1,$2,$3,$4,$5,'draft',$6)",
      [
        body.equipmentId || null,
        title,
        purchase,
        percent,
        (purchase * percent) / 100,
        String(body.note ?? "").slice(0, 500),
      ],
    );
  } else if (action === "subsidy-status") {
    const id = Number(body.id);
    const status = String(body.status ?? "");
    if (!id || !["draft", "submitted", "approved", "received", "rejected"].includes(status))
      return NextResponse.json({ error: "Choose a valid claim status." }, { status: 400 });
    await query(
      "UPDATE subsidy_claims SET status=$2,submitted_at=CASE WHEN $2='submitted' THEN CURRENT_DATE ELSE submitted_at END,received_at=CASE WHEN $2='received' THEN CURRENT_DATE ELSE received_at END WHERE id=$1",
      [id, status],
    );
  } else if (action === "remind") {
    const bookingId = Number(body.bookingId);
    const result = await query<{
      farmer_id: string;
      user_id: string | null;
      farmer_name: string;
      booking_no: string;
      due: string;
    }>(
      `SELECT b.farmer_id,f.user_id,COALESCE(u.full_name,f.farm_name) farmer_name,b.booking_no,
      b.total_amount-COALESCE((SELECT SUM(amount) FROM payments WHERE booking_id=b.id),0) due FROM bookings b JOIN farmers f ON f.id=b.farmer_id LEFT JOIN users u ON u.id=f.user_id WHERE b.id=$1`,
      [bookingId],
    );
    const bill = result.rows[0];
    if (!bill || Number(bill.due) <= 0)
      return NextResponse.json({ error: "That bill has no outstanding amount." }, { status: 400 });
    await query(
      "INSERT INTO notifications (user_id,farmer_id,title,message,kind) VALUES ($1,$2,$3,$4,'bill')",
      [
        bill.user_id,
        bill.farmer_id,
        `Payment reminder ${bill.booking_no}`,
        `Namaste ${bill.farmer_name}, Dharti Agri Rentals ke ${bill.booking_no} bill ka ₹${Math.round(Number(bill.due)).toLocaleString("en-IN")} balance baaki hai. Fasl bikne ke baad cash ya UPI se jama karein. Dhanyavaad.`,
      ],
    );
    await query("UPDATE bookings SET reminder_sent_at=NOW() WHERE id=$1", [bookingId]);
  } else return NextResponse.json({ error: "Unknown finance action." }, { status: 400 });
  return NextResponse.json({ ok: true }, { status: 201 });
}
