import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { FieldForm } from "@/components/field-form";
export default async function FieldsPage() {
  const user = await getSession();
  if (!user) redirect("/sign-in");
  const result = await query<{
    id: string;
    name: string;
    village: string;
    area_acres: string;
    crop: string;
    farmer_name: string;
  }>(
    `SELECT x.id,x.name,x.village,x.area_acres,x.crop,COALESCE(u.full_name,'Farmer') farmer_name FROM fields x LEFT JOIN farmers f ON f.id=x.farmer_id LEFT JOIN users u ON u.id=f.user_id ${user.role === "farmer" ? "WHERE x.farmer_id=$1" : ""} ORDER BY x.name`,
    user.role === "farmer" ? [user.farmer_id] : [],
  );
  return (
    <div className="page-wrap">
      <header className="topbar">
        <div>
          <div className="breadcrumb">
            WORKSPACE <span>/</span> FIELDS
          </div>
          <h1>
            Fields <span className="heading-count">{result.rows.length}</span>
          </h1>
          <p className="page-subtitle">Save each field once in acres for faster, consistent bookings.</p>
        </div>
        {user.role === "farmer" && <FieldForm />}
      </header>
      {result.rows.length ? (
        <section className="field-grid">
          {result.rows.map((field) => (
            <article className="surface-card field-card" key={field.id}>
              <div className="field-card-art">
                <span>⌂</span>
                <small>{field.village || "FIELD"}</small>
              </div>
              <div className="field-card-copy">
                <span className="eyebrow">{field.farmer_name}</span>
                <h2>{field.name}</h2>
                <div className="field-card-bottom">
                  <strong>
                    {Number(field.area_acres).toLocaleString("en-IN")} <small>acres</small>
                  </strong>
                  <span>{field.crop || "Crop not set"}</span>
                </div>
              </div>
            </article>
          ))}
        </section>
      ) : (
        <section className="surface-card page-empty">
          <div className="empty-illustration">⌂</div>
          <h2>No fields have been added</h2>
          <p>Farmers can add fields from their account to keep their land details handy.</p>
          {user.role === "farmer" && <FieldForm />}
        </section>
      )}
    </div>
  );
}
