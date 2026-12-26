
import { redirect } from "next/navigation";

import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { money } from "@/lib/format";

import { EquipmentForm } from "@/components/equipment-form";


export default async function EquipmentPage() {

  // 1. Get the current user's session
  const user = await getSession();


  // 2. Check authentication
  if (!user) {
    redirect("/login");
  }


  // 3. Fetch equipment records from PostgreSQL
  const result = await query<{
    id: string;
    name: string;
    category: string;
    model: string;
    description: string;
    daily_rate: string;
    status: string;
    location: string;
  }>(
    `SELECT
      id,
      name,
      category,
      model,
      description,
      daily_rate,
      status,
      location
    FROM equipment
    ORDER BY name`
  );


  // 4. Render Equipment Page
  return (

    <div className="page-wrap">

      {/* Page Header */}
      <header className="topbar">

        <div>

          <div className="breadcrumb">
            WORKSPACE <span>/</span> EQUIPMENT
          </div>

          <h1>
            Equipment

            <span className="heading-count">
              {result.rows.length}
            </span>
          </h1>

          <p className="page-subtitle">
            Your shared fleet, ready for the work ahead.
          </p>

        </div>


        {/* Equipment Form */}
        <EquipmentForm
          canManage={user.role !== "farmer"}
        />

      </header>


      {/* 5. Check whether equipment exists */}
      {!result.rows.length ? (

        // Empty State
        <section className="surface-card page-empty">

          <div className="empty-illustration">
            ⚙
          </div>

          <h2>
            Your equipment list is ready
          </h2>

          <p>
            Add a tractor, harvester, or tool to
            start taking bookings.
          </p>


          {/* Only managers can add equipment */}
          {user.role !== "farmer" && (

            <EquipmentForm canManage />

          )}

        </section>

      ) : (

        // 6. Display Equipment Cards
        <section className="equipment-grid">

          {result.rows.map((item) => (

            <article
              className="equipment-card"
              key={item.id}
            >

              {/* Equipment Image / Icon */}
              <div className="equipment-photo">

                <span className="machine-icon large">

                  {item.category.toLowerCase().includes("tractor")
                    ? "🚜"
                    : "⚙"}

                </span>


                {/* Equipment Status */}
                <span
                  className={`status-pill ${item.status}`}
                >
                  {item.status}
                </span>

              </div>


              {/* Equipment Information */}
              <div className="equipment-copy">

                <div className="eyebrow">
                  {item.category}
                </div>


                <h2>
                  {item.name}
                </h2>


                {/* Equipment Model */}
                {item.model && (

                  <p className="equipment-model">
                    {item.model}
                  </p>

                )}


                {/* Equipment Description */}
                <p className="equipment-description">

                  {item.description ||
                    "Well maintained and ready to help with your next field job."}

                </p>


                {/* Price and Location */}
                <div className="equipment-card-foot">

                  <div>

                    <strong>
                      {money(item.daily_rate)}
                    </strong>

                    <small>
                      / day
                    </small>

                  </div>


                  <span className="equipment-location">
                    ⌖ {item.location || "Local depot"}
                  </span>

                </div>

              </div>

            </article>

          ))}

        </section>

      )}

    </div>
  );
}
