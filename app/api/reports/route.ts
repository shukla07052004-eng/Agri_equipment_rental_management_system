import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";

export async function GET(request: Request) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  if (user.role === "farmer") return NextResponse.json({ error: "Owner access required." }, { status: 403 });
  const period = new URL(request.url).searchParams.get("period") ?? "season";
  const days = period === "today" ? 1 : period === "week" ? 7 : 180;
  const [summary, machines, villages, months, alerts, jobs, queue] = await Promise.all([
    query(
      `SELECT
      (SELECT COALESCE(SUM(amount),0) FROM payments WHERE paid_at >= CURRENT_DATE - ($1::int - 1)) revenue,
      (SELECT COALESCE(SUM(b.total_amount - COALESCE(p.paid,0)),0) FROM bookings b LEFT JOIN (SELECT booking_id,SUM(amount) paid FROM payments GROUP BY booking_id) p ON p.booking_id=b.id WHERE b.status='completed') outstanding,
      (SELECT COUNT(*) FROM bookings WHERE status IN ('pending','confirmed','active','in_progress')) active_bookings,
      (SELECT COUNT(*) FROM bookings WHERE status='pending') pending_bookings,
      (SELECT COUNT(*) FROM jobs WHERE status IN ('assigned','in_progress')) active_jobs,
      (SELECT COUNT(*) FROM equipment WHERE status='available') available_machines,
      (SELECT COUNT(*) FROM equipment WHERE status='working') rented_machines,
      (SELECT COUNT(*) FROM equipment WHERE status='maintenance' OR engine_hours >= service_due_hours) maintenance_count,
      (SELECT COUNT(*) FROM jobs WHERE status='completed' AND completed_at::date=CURRENT_DATE) completed_today,
      (SELECT COUNT(*) FROM farmers) farmers,
      (SELECT COUNT(*) FROM equipment) machines`,
      [days],
    ),
    query(
      `SELECT e.id,e.name,e.category,e.status,e.location,e.engine_hours,e.service_due_hours,
      COALESCE((SELECT SUM(b.total_amount) FROM bookings b WHERE b.equipment_id=e.id AND b.status='completed' AND b.created_at >= CURRENT_DATE - ($1::int - 1)),0) revenue,
      COALESCE((SELECT SUM(x.amount) FROM expenses x WHERE x.equipment_id=e.id AND x.expense_date >= CURRENT_DATE - ($1::int - 1)),0) +
      COALESCE((SELECT SUM(f.amount) FROM fuel_logs f WHERE f.equipment_id=e.id AND f.logged_at >= CURRENT_DATE - ($1::int - 1)),0) +
      COALESCE((SELECT SUM(m.cost) FROM maintenance m WHERE m.equipment_id=e.id AND m.created_at >= CURRENT_DATE - ($1::int - 1)),0) +
      COALESCE((SELECT SUM(j.operator_pay) FROM jobs j JOIN bookings b ON b.id=j.booking_id WHERE b.equipment_id=e.id AND j.created_at >= CURRENT_DATE - ($1::int - 1)),0) running_cost,
      COALESCE((SELECT SUM(GREATEST(1,b.end_date-b.start_date+1)) FROM bookings b WHERE b.equipment_id=e.id AND b.start_date >= CURRENT_DATE - 30 AND b.status IN ('confirmed','active','in_progress','completed')),0) booked_days
      FROM equipment e ORDER BY revenue DESC`,
      [days],
    ),
    query(`SELECT f.village,COUNT(DISTINCT f.id) farmers,
      COALESCE(SUM(b.total_amount - COALESCE(p.paid,0)),0) outstanding,
      COALESCE(SUM(CASE WHEN b.end_date < CURRENT_DATE AND (b.total_amount - COALESCE(p.paid,0)) > 0 THEN b.total_amount - COALESCE(p.paid,0) ELSE 0 END),0) overdue
      FROM farmers f LEFT JOIN bookings b ON b.farmer_id=f.id AND b.status='completed'
      LEFT JOIN (SELECT booking_id,SUM(amount) paid FROM payments GROUP BY booking_id) p ON p.booking_id=b.id
      GROUP BY f.village ORDER BY outstanding DESC LIMIT 12`),
    query(`SELECT TO_CHAR(m.month_start,'Mon') AS month_label,COALESCE(r.revenue,0) revenue,COALESCE(c.cost,0) cost FROM
      (SELECT DATE_TRUNC('month',CURRENT_DATE - (n || ' months')::interval) AS month_start FROM generate_series(5,0,-1) n) m
      LEFT JOIN (SELECT DATE_TRUNC('month',paid_at) AS month_start,SUM(amount) revenue FROM payments GROUP BY 1) r USING (month_start)
      LEFT JOIN (SELECT month_start,SUM(cost) cost FROM (SELECT DATE_TRUNC('month',expense_date) AS month_start,amount cost FROM expenses UNION ALL SELECT DATE_TRUNC('month',logged_at),amount FROM fuel_logs UNION ALL SELECT DATE_TRUNC('month',created_at),cost FROM maintenance UNION ALL SELECT DATE_TRUNC('month',j.created_at),j.operator_pay FROM jobs j) x GROUP BY 1) c USING (month_start) ORDER BY m.month_start`),
    query(`SELECT e.id,e.name,e.engine_hours,e.service_due_hours,m.summary,m.scheduled_date,m.status
      FROM equipment e LEFT JOIN LATERAL (SELECT * FROM maintenance WHERE equipment_id=e.id AND status <> 'completed' ORDER BY scheduled_date LIMIT 1) m ON TRUE
      WHERE e.engine_hours >= e.service_due_hours OR e.status='maintenance' OR m.scheduled_date <= CURRENT_DATE + 7
      ORDER BY (e.engine_hours >= e.service_due_hours) DESC,m.scheduled_date LIMIT 12`),
    query(`SELECT j.id,j.status,j.area_acres,j.start_meter,j.end_meter,j.started_at,j.completed_at,j.farmer_confirmed,
      b.booking_no,b.start_date,b.end_date,e.name equipment_name,f.farm_name,f.village,u.full_name farmer_name,w.worker_name
      FROM jobs j JOIN bookings b ON b.id=j.booking_id JOIN equipment e ON e.id=b.equipment_id JOIN farmers f ON f.id=b.farmer_id
      LEFT JOIN users u ON u.id=f.user_id LEFT JOIN workers w ON w.worker_id=j.operator_id
      ORDER BY j.created_at DESC LIMIT 10`),
    query(`SELECT b.id,b.booking_no,b.queue_no,b.start_date,b.end_date,b.status,b.source,b.group_name,b.total_amount,b.rate_unit,b.quantity,j.id job_id,
      e.name equipment_name,e.category,e.status equipment_status,f.farm_name,f.village,f.phone farmer_phone,u.full_name farmer_name,w.worker_name
      FROM bookings b JOIN equipment e ON e.id=b.equipment_id JOIN farmers f ON f.id=b.farmer_id
      LEFT JOIN users u ON u.id=f.user_id LEFT JOIN workers w ON w.worker_id=b.operator_id LEFT JOIN jobs j ON j.booking_id=b.id
      WHERE b.status IN ('pending','confirmed','active','in_progress') ORDER BY b.queue_no LIMIT 20`),
  ]);
  return NextResponse.json({
    summary: summary.rows[0],
    machines: machines.rows.map((m) => ({
      ...m,
      utilization: Math.min(100, Math.round((Number(m.booked_days) / 30) * 100)),
    })),
    villages: villages.rows,
    months: months.rows,
    alerts: alerts.rows,
    jobs: jobs.rows,
    queue: queue.rows,
  });
}
