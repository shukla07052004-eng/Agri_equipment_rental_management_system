import Link from "next/link";
import { query } from "@/lib/db";
import { dateLabel, money } from "@/lib/format";
import { getSession } from "@/lib/auth";

export default async function DashboardPage() {
  const user = await getSession();
  if (!user) return null;
  const filter = user.role === "farmer" ? " WHERE b.farmer_id=$1" : "";
  const values = user.role === "farmer" ? [user.farmer_id] : [];
  const [equipmentCount, availableCount, bookingCount, revenue, recent, equipment] = await Promise.all([
    query<{ count: string }>("SELECT COUNT(*) count FROM equipment"),
    query<{ count: string }>("SELECT COUNT(*) count FROM equipment WHERE status='available'"),
    query<{ count: string }>(`SELECT COUNT(*) count FROM bookings b${filter}`, values),
    query<{ total: string }>(`SELECT COALESCE(SUM(p.amount),0) total FROM payments p JOIN bookings b ON b.id=p.booking_id${filter}`, values),
    query<{ booking_no: string; full_name: string | null; equipment_name: string; start_date: string; status: string }>(`SELECT b.booking_no,u.full_name,e.name equipment_name,b.start_date,b.status FROM bookings b JOIN equipment e ON e.id=b.equipment_id JOIN farmers f ON f.id=b.farmer_id LEFT JOIN users u ON u.id=f.user_id${filter} ORDER BY b.created_at DESC LIMIT 5`, values),
    query<{ name: string; category: string; daily_rate: string; status: string }>("SELECT name,category,daily_rate,status FROM equipment ORDER BY created_at DESC LIMIT 4"),
  ]);
  const stats = [equipmentCount.rows[0].count, bookingCount.rows[0].count, money(revenue.rows[0].total)];
  const details = [`${availableCount.rows[0].count} ready to rent`, "Across all seasons", "Payments received"];
  return <div className="page-wrap"><header className="topbar"><div><div className="breadcrumb">WORKSPACE <span>/</span> OVERVIEW</div><h1>Good morning, {user.full_name.split(" ")[0]} <span className="wave">✳</span></h1><p className="page-subtitle">Here’s what’s happening across your farm community.</p></div><Link className="button button-primary" href="/bookings">＋ New booking</Link></header>
    <section className="stats-grid">{stats.map((value,index)=><div className="stat-card" key={index}><div className="stat-card-top"><span>{["FLEET SIZE","BOOKINGS","REVENUE COLLECTED"][index]}</span><span className={`stat-icon stat-icon-${index}`}>{["⚙","▣","₹"][index]}</span></div><div className="stat-value">{value}</div><div className="stat-detail"><span className="dot-green" />{details[index]}</div></div>)}</section>
    <section className="dashboard-grid"><div className="surface-card bookings-card"><div className="section-heading"><div><span className="eyebrow">KEEP THINGS MOVING</span><h2>Recent bookings</h2></div><Link href="/bookings" className="text-link">All bookings →</Link></div>{recent.rows.length?<div className="table-scroll"><table><thead><tr><th>BOOKING</th><th>FARMER</th><th>EQUIPMENT</th><th>START DATE</th><th>STATUS</th></tr></thead><tbody>{recent.rows.map(row=><tr key={row.booking_no}><td className="booking-number">{row.booking_no}</td><td>{row.full_name||"Farmer"}</td><td>{row.equipment_name}</td><td>{dateLabel(row.start_date)}</td><td><span className={`status-pill ${row.status}`}>{row.status}</span></td></tr>)}</tbody></table></div>:<div className="empty-state"><span>▤</span><strong>No bookings yet</strong><p>Your first equipment booking will show up here.</p></div>}</div>
      <aside className="surface-card fleet-card"><div className="section-heading"><div><span className="eyebrow">READY FOR THE FIELD</span><h2>Equipment</h2></div><Link href="/equipment" className="icon-link" aria-label="View equipment">↗</Link></div><div className="fleet-list">{equipment.rows.map(item=><div className="fleet-item" key={item.name}><div className="machine-icon">{item.category.toLowerCase().includes("tractor")?"🚜":"⚙"}</div><div className="fleet-info"><strong>{item.name}</strong><small>{item.category} · {money(item.daily_rate)}/day</small></div><span className={`status-dot ${item.status}`} /></div>)}</div><Link className="fleet-bottom-link" href="/equipment">Browse all equipment →</Link></aside>
    </section><section className="season-banner"><div className="season-icon">✳</div><div><span className="eyebrow light">A GOOD SEASON STARTS WITH A PLAN</span><h2>Every acre deserves the right tools.</h2><p>Find equipment that fits your field, your timing, and your budget.</p></div><Link className="button button-light" href="/equipment">Explore equipment →</Link></section></div>;
}
