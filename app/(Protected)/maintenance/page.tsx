import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { dateLabel, money } from "@/lib/format";
import { MaintenanceForm } from "@/components/maintenance-form";

export default async function MaintenancePage() {
  const user = await getSession(); if (!user) redirect("/login");
  const [tasks, equipment] = await Promise.all([
    query<{ id: string; summary: string; equipment_name: string; scheduled_date: string; completed_date: string | null; cost: string; status: string }>("SELECT m.id,m.summary,e.name equipment_name,m.scheduled_date,m.completed_date,m.cost,m.status FROM maintenance m JOIN equipment e ON e.id=m.equipment_id ORDER BY m.scheduled_date DESC"),
    query<{ id: string; name: string }>("SELECT id,name FROM equipment ORDER BY name"),
  ]);
  return <div className="page-wrap"><header className="topbar"><div><div className="breadcrumb">WORKSPACE <span>/</span> MAINTENANCE</div><h1>Keep the fleet field-ready</h1><p className="page-subtitle">Service schedules and repairs for shared equipment.</p></div>{user.role !== "farmer" && <MaintenanceForm equipment={equipment.rows} />}</header><section className="surface-card list-card">{tasks.rows.length ? <div className="table-scroll"><table><thead><tr><th>SERVICE TASK</th><th>EQUIPMENT</th><th>SCHEDULED</th><th>COST</th><th>STATUS</th></tr></thead><tbody>{tasks.rows.map((task) => <tr key={task.id}><td className="booking-number">{task.summary}</td><td>{task.equipment_name}</td><td>{dateLabel(task.scheduled_date)}</td><td>{money(task.cost)}</td><td><span className={`status-pill ${task.status}`}>{task.status.replace("_", " ")}</span></td></tr>)}</tbody></table></div> : <div className="empty-state"><span>⌁</span><strong>No maintenance scheduled</strong><p>Planned care keeps equipment working when the field needs it.</p></div>}</section></div>;
}
