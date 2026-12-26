import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";

const cell = (value: unknown) => {
  const text = String(value ?? "");
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
};

export async function GET() {
  const user = await getSession();
  if (!user) return new Response("Sign in required.", { status: 401 });
  if (user.role === "farmer") return new Response("Owner access required.", { status: 403 });
  const [machines, villages] = await Promise.all([
    query(`SELECT e.name,COALESCE(SUM(CASE WHEN b.status='completed' THEN b.total_amount ELSE 0 END),0) revenue,
      COALESCE((SELECT SUM(f.amount) FROM fuel_logs f WHERE f.equipment_id=e.id),0)+
      COALESCE((SELECT SUM(x.amount) FROM expenses x WHERE x.equipment_id=e.id),0)+
      COALESCE((SELECT SUM(m.cost) FROM maintenance m WHERE m.equipment_id=e.id),0)+
      COALESCE((SELECT SUM(j.operator_pay) FROM jobs j JOIN bookings x ON x.id=j.booking_id WHERE x.equipment_id=e.id),0) cost,
      COALESCE(SUM(GREATEST(1,b.end_date-b.start_date+1)),0) booked_days
      FROM equipment e LEFT JOIN bookings b ON b.equipment_id=e.id AND b.status IN ('confirmed','active','in_progress','completed') GROUP BY e.id ORDER BY e.name`),
    query(`SELECT f.village,COALESCE(SUM(b.total_amount-COALESCE(p.paid,0)),0) outstanding FROM farmers f
      LEFT JOIN bookings b ON b.farmer_id=f.id AND b.status='completed'
      LEFT JOIN (SELECT booking_id,SUM(amount) paid FROM payments GROUP BY booking_id) p ON p.booking_id=b.id GROUP BY f.village ORDER BY f.village`),
  ]);
  const rows = [
    [
      "record_type",
      "machine_or_village",
      "revenue_inr",
      "running_cost_inr",
      "outstanding_inr",
      "utilization_percent",
    ],
  ];
  for (const item of machines.rows)
    rows.push([
      "machine",
      item.name,
      item.revenue,
      item.cost,
      0,
      Math.min(100, Math.round((Number(item.booked_days) / 30) * 100)),
    ]);
  for (const item of villages.rows) rows.push(["village", item.village, 0, 0, item.outstanding, 0]);
  const csv = rows.map((row) => row.map(cell).join(",")).join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="dharti-operations-report.csv"',
    },
  });
}
