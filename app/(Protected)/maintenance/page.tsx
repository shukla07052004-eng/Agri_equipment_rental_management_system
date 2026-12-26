import { redirect } from "next/navigation";
import { MaintenanceActions } from "@/components/maintenance-actions";
import { MaintenanceForm } from "@/components/maintenance-form";
import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { dateLabel, money } from "@/lib/format";

export default async function MaintenancePage() {
  const user = await getSession();
  if (!user) redirect("/sign-in");
  const [tasks, equipment, parts] = await Promise.all([
    query<{
      id: string;
      summary: string;
      equipment_name: string;
      scheduled_date: string;
      completed_date: string | null;
      cost: string;
      status: string;
      engine_hours_due: string | null;
      engine_hours: string;
      part_name: string | null;
      mechanic: string;
    }>(
      "SELECT m.id,m.summary,e.name equipment_name,m.scheduled_date,m.completed_date,m.cost,m.status,m.engine_hours_due,e.engine_hours,p.name part_name,m.mechanic FROM maintenance m JOIN equipment e ON e.id=m.equipment_id LEFT JOIN spare_parts p ON p.id=m.part_id ORDER BY (m.status='due') DESC,m.scheduled_date DESC",
    ),
    query<{ id: string; name: string; engine_hours: string; service_due_hours: string }>(
      "SELECT id,name,engine_hours,service_due_hours FROM equipment ORDER BY name",
    ),
    query<{ id: string; name: string; quantity: number }>(
      "SELECT id,name,quantity FROM spare_parts ORDER BY name",
    ),
  ]);
  return (
    <div className="page-wrap">
      <header className="topbar">
        <div className="breadcrumb">
          WORKSPACE <span>/</span> MAINTENANCE
        </div>
        <h1>Keep the fleet field-ready</h1>
        <div>
          <p className="page-subtitle">Service by date and engine hours, with parts and breakdown alerts.</p>
        </div>
        {user.role !== "farmer" && <MaintenanceForm equipment={equipment.rows} parts={parts.rows} />}
      </header>
      <section className="surface-card list-card">
        {tasks.rows.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Machine / task</th>
                  <th>Meter</th>
                  <th>Scheduled</th>
                  <th>Part</th>
                  <th>Mechanic</th>
                  <th>Cost</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {tasks.rows.map((task) => (
                  <tr key={task.id}>
                    <td>
                      <strong>{task.equipment_name}</strong>
                      <small className="block text-slate-500">{task.summary}</small>
                    </td>
                    <td>
                      {task.engine_hours_due
                        ? `${task.engine_hours} / ${task.engine_hours_due}h`
                        : "Date based"}
                    </td>
                    <td>{dateLabel(task.scheduled_date)}</td>
                    <td>{task.part_name || "—"}</td>
                    <td>
                      {task.mechanic && task.status === "due" ? (
                        <a
                          className="text-emerald-700"
                          href={`sms:${task.mechanic}?body=${encodeURIComponent(`Dharti Agri Rentals breakdown: ${task.equipment_name}, ${task.summary}. Please attend now.`)}`}>
                          Text mechanic
                        </a>
                      ) : (
                        task.mechanic || "—"
                      )}
                    </td>
                    <td>{money(task.cost)}</td>
                    <td>
                      <span className={`status-pill ${task.status}`}>{task.status}</span>
                    </td>
                    <td>
                      {task.status !== "completed" && user.role !== "farmer" && (
                        <MaintenanceActions id={task.id} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <span>⌁</span>
            <strong>No maintenance scheduled</strong>
            <p>Planned care keeps equipment working when the field needs it.</p>
          </div>
        )}
      </section>
      <section className="mt-5 grid gap-3 md:grid-cols-3">
        {equipment.rows
          .filter((item) => Number(item.engine_hours) >= Number(item.service_due_hours))
          .map((item) => (
            <article
              key={item.id}
              className="rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-900">
              {item.name} is due at {item.service_due_hours} engine hours. Current reading:{" "}
              {item.engine_hours}h.
            </article>
          ))}
      </section>
    </div>
  );
}
