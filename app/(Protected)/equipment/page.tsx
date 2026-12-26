import { redirect } from "next/navigation";
import { EquipmentForm } from "@/components/equipment-form";
import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { money } from "@/lib/format";
import { EquipmentStatusControl } from "@/components/equipment-status-control";

export default async function EquipmentPage() {
  const user = await getSession();
  if (!user) redirect("/sign-in");
  const equipment = await query<{
    id: string;
    name: string;
    category: string;
    model: string;
    status: string;
    location: string;
    daily_rate: string;
    hourly_rate: string;
    acre_rate: string;
    engine_hours: string;
    service_due_hours: string;
    deposit_amount: string;
  }>("SELECT * FROM equipment ORDER BY category,name");
  return (
    <div className="page-wrap">
      <header className="topbar">
        <div>
          <div className="breadcrumb">
            WORKSPACE <span>/</span> EQUIPMENT
          </div>
          <h1>
            Shared fleet <span className="heading-count">{equipment.rows.length}</span>
          </h1>
          <p className="page-subtitle">
            Rates, location, availability and service meter in acres, hours and days.
          </p>
        </div>
        <EquipmentForm canManage={user.role !== "farmer"} />
      </header>
      <section className="surface-card list-card">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Machine</th>
                <th>Village / depot</th>
                <th>Rates</th>
                <th>Meter / service due</th>
                <th>Deposit</th>
                <th>Status</th>
                {user.role !== "farmer" && <th>Manage</th>}
              </tr>
            </thead>
            <tbody>
              {equipment.rows.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.name}</strong>
                    <small className="block text-slate-500">
                      {item.category} · {item.model}
                    </small>
                  </td>
                  <td>{item.location || "Dharti depot"}</td>
                  <td>
                    <span>{Number(item.hourly_rate) ? `${money(item.hourly_rate)}/hour` : ""}</span>
                    {Number(item.acre_rate) > 0 && (
                      <span className="block">{money(item.acre_rate)}/acre</span>
                    )}
                    {Number(item.daily_rate) > 0 && (
                      <span className="block">{money(item.daily_rate)}/day</span>
                    )}
                  </td>
                  <td>
                    {item.engine_hours}h / due {item.service_due_hours}h
                  </td>
                  <td>{Number(item.deposit_amount) > 0 ? money(item.deposit_amount) : "—"}</td>
                  <td>
                    <span className={`status-pill ${item.status}`}>{item.status}</span>
                  </td>
                  {user.role !== "farmer" && (
                    <td>
                      <EquipmentStatusControl id={item.id} status={item.status} />
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!equipment.rows.length && (
          <div className="empty-state">
            <span>⚙</span>
            <strong>No equipment yet</strong>
            <p>Add the first machine or run the demo seed.</p>
          </div>
        )}
      </section>
    </div>
  );
}
