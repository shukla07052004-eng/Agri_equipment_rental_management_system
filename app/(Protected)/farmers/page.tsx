
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { FarmerForm } from "@/components/farmer-form";

export default async function FarmersPage() {

    // 1. Check whether the user is logged in
    const user = await getSession();

    if (!user) {
        redirect("/sign-in");
    }

    // 2. Fetch farmers' information from PostgreSQL
    const result = await query<{
        id: string;
        full_name: string;
        email: string;
        phone: string;
        village: string;
        farm_name: string;
        booking_count: string;
        acres: string;
    }>(
        `
        SELECT
            f.id,

            COALESCE(
                u.full_name,
                f.farm_name,
                'Farmer'
            ) AS full_name,

            COALESCE(u.email, '') AS email,

            f.phone,
            f.village,
            f.farm_name,

            -- Count total bookings made by this farmer
            (
                SELECT COUNT(*)
                FROM bookings b
                WHERE b.farmer_id = f.id
            ) AS booking_count,

            -- Calculate total agricultural land
            COALESCE(
                (
                    SELECT SUM(area_acres)
                    FROM fields x
                    WHERE x.farmer_id = f.id
                ),
                0
            ) AS acres

        FROM farmers f

        LEFT JOIN users u
            ON u.id = f.user_id

        ${
            user.role === "farmer"
                ? "WHERE f.id = $1"
                : ""
        }

        ORDER BY full_name
        `,

        // Pass farmer ID only when the logged-in user is a farmer
        user.role === "farmer"
            ? [user.farmer_id]
            : []
    );

    // 3. Display the Farmers Page
    return (

        <div className="page-wrap">

            {/* Page Header */}
            <header className="topbar">

                <div>

                    <div className="breadcrumb">
                        WORKSPACE
                        <span>/</span>
                        FARMERS
                    </div>

                    <h1>
                        Farm community

                        <span className="heading-count">
                            {result.rows.length}
                        </span>
                    </h1>

                    <p className="page-subtitle">
                        The people and farms growing together.
                    </p>

                </div>

                {user.role !== "farmer" && <FarmerForm />}

            </header>

            {/* Farmers List */}
            <section className="farmer-grid">

                {result.rows.map((farmer) => (

                    <article
                        key={farmer.id}
                        className="surface-card farmer-card"
                    >

                        {/* Farmer Avatar */}
                        <div className="farmer-avatar">
                            {farmer.full_name[0]?.toUpperCase() ?? "F"}
                        </div>

                        {/* Farmer Information */}
                        <div className="farmer-main">

                            <h2>
                                {farmer.full_name}
                            </h2>

                            <p>
                                {farmer.farm_name || "Fieldshare farmer"}
                            </p>

                        </div>

                        {/* Contact Details */}
                        <div className="farmer-details">

                            <span>
                                ⌖ {farmer.village || "Village not added"}
                            </span>

                            <span>
                                ☎ {farmer.phone || "Phone not added"}
                            </span>

                        </div>

                        {/* Farmer Statistics */}
                        <div className="farmer-stats">

                            <div>
                                <strong>
                                    {farmer.booking_count}
                                </strong>

                                <small>
                                    Bookings
                                </small>
                            </div>

                            <div>
                                <strong>
                                    {Number(farmer.acres).toLocaleString("en-IN")}
                                </strong>

                                <small>
                                    Acres listed
                                </small>
                            </div>

                        </div>

                    </article>

                ))}

                {/* Display when no farmers exist */}
                {!result.rows.length && (

                    <section className="surface-card page-empty">

                        <div className="empty-illustration">
                            ♧
                        </div>

                        <h2>
                            Your community starts here
                        </h2>

                        <p>
                            Farmer accounts appear as people join Fieldshare.
                        </p>

                    </section>

                )}

            </section>

        </div>

    );
}
