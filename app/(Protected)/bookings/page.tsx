
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { dateLabel, money } from "@/lib/format";
import { BookingForm } from "@/components/booking-form";

export default async function BookingsPage() {

    // 1. Check whether the user is logged in
    const user = await getSession();

    if (!user) {
        redirect("/sign-in");
    }

    // 2. Filter bookings if the logged-in user is a farmer
    const own =
        user.role === "farmer"
            ? "WHERE b.farmer_id=$1"
            : "";

    const args =
        user.role === "farmer"
            ? [user.farmer_id]
            : [];

    // 3. Fetch bookings, equipment and farmers from database
    const [bookings, equipment, farmers, fields] = await Promise.all([

        // Fetch all relevant booking details
        query<{
            id: string;
            booking_no: string;
            farmer_name: string;
            equipment_name: string;
            start_date: string;
            end_date: string;
            status: string;
            total_amount: string;
        }>(
            `
            SELECT
                b.id,
                b.booking_no,
                u.full_name AS farmer_name,
                e.name AS equipment_name,
                b.start_date,
                b.end_date,
                b.status,
                b.total_amount
            FROM bookings b
            JOIN equipment e
                ON e.id = b.equipment_id
            JOIN farmers f
                ON f.id = b.farmer_id
            LEFT JOIN users u
                ON u.id = f.user_id
            ${own}
            ORDER BY b.created_at DESC
            `,
            args
        ),

        // Fetch equipment details
        query<{
            id: string;
            name: string;
            category: string;
            daily_rate: string;
            hourly_rate: string;
            acre_rate: string;
            status: string;
        }>(
            `
            SELECT
                id,
                name,
                daily_rate,
                hourly_rate,
                acre_rate,
                category,
                status
            FROM equipment
            ORDER BY name
            `
        ),

        // Fetch farmers' details
        query<{
            id: string;
            name: string;
        }>(
            `
            SELECT
                f.id,
                COALESCE(
                    u.full_name,
                    f.farm_name,
                    'Farmer'
                ) AS name
            FROM farmers f
            LEFT JOIN users u
                ON u.id = f.user_id
            ORDER BY name
            `
        )

        ,query<{ id: string; name: string; farmer_id: string; area_acres: string; village: string }>(
            `SELECT id,name,farmer_id,area_acres,village FROM fields ${user.role === "farmer" ? "WHERE farmer_id=$1" : ""} ORDER BY name`,
            user.role === "farmer" ? [user.farmer_id] : []
        )

    ]);

    // 4. Display the page
    return (

        <div className="page-wrap">

            {/* Page Header */}
            <header className="topbar">

                <div>

                    <div className="breadcrumb">
                        WORKSPACE
                        <span>/</span>
                        BOOKINGS
                    </div>

                    <h1>
                        Bookings
                        <span className="heading-count">
                            {bookings.rows.length}
                        </span>
                    </h1>

                    <p className="page-subtitle">
                        Equipment requests, from the first field day to return.
                    </p>

                </div>

                {/* Booking Form */}
                <BookingForm
                    equipment={equipment.rows}
                    farmers={farmers.rows}
                    fields={fields.rows}
                    ownFarmerId={
                        user.role === "farmer"
                            ? user.farmer_id
                            : null
                    }
                />

            </header>

            {/* Booking List */}
            <section className="surface-card list-card">

                {bookings.rows.length ? (

                    // If bookings exist, display the table
                    <div className="table-scroll">

                        <table>

                            <thead>
                                <tr>
                                    <th>BOOKING</th>
                                    <th>FARMER</th>
                                    <th>EQUIPMENT</th>
                                    <th>DATES</th>
                                    <th>AMOUNT</th>
                                    <th>STATUS</th>
                                </tr>
                            </thead>

                            <tbody>

                                {bookings.rows.map((booking) => (

                                    <tr key={booking.id}>

                                        <td className="booking-number">
                                            {booking.booking_no}
                                        </td>

                                        <td>
                                            {booking.farmer_name || "Farmer"}
                                        </td>

                                        <td>
                                            {booking.equipment_name}
                                        </td>

                                        <td>
                                            {dateLabel(booking.start_date)}
                                            {" – "}
                                            {dateLabel(booking.end_date)}
                                        </td>

                                        <td>
                                            {money(booking.total_amount)}
                                        </td>

                                        <td>
                                            <span
                                                className={`status-pill ${booking.status}`}
                                            >
                                                {booking.status}
                                            </span>
                                        </td>

                                    </tr>

                                ))}

                            </tbody>

                        </table>

                    </div>

                ) : (

                    // If no bookings exist, display this message
                    <div className="empty-state">

                        <span>▣</span>

                        <strong>
                            Nothing booked just yet
                        </strong>

                        <p>
                            Pick equipment and dates to get your field work moving.
                        </p>

                    </div>

                )}

            </section>

        </div>

    );
}
