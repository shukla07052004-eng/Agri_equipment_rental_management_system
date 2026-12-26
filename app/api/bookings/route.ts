
import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { pool, query } from "@/lib/db";


// ========================================
// GET: Fetch all bookings
// ========================================

export async function GET() {

    // Step 1: Check user authentication
    const session = await getSession();

    if (!session) {
        return NextResponse.json(
            { error: "Sign in required." },
            { status: 401 }
        );
    }


    // Step 2: Prepare query parameters
    const values: unknown[] = [];

    // Apply farmer-specific filter
    const farmerFilter =
        session.role === "farmer"
            ? "WHERE b.farmer_id = $1"
            : "";

    if (session.role === "farmer") {
        values.push(session.farmer_id);
    }


    // Step 3: Fetch booking records
    const result = await query(
        `
            SELECT
                b.id,
                b.booking_no,
                b.start_date,
                b.end_date,
                b.status,
                b.total_amount,

                e.name AS equipment_name,
                u.full_name AS farmer_name

            FROM bookings b

            JOIN equipment e
                ON e.id = b.equipment_id

            JOIN farmers f
                ON f.id = b.farmer_id

            LEFT JOIN users u
                ON u.id = f.user_id

            ${farmerFilter}

            ORDER BY b.start_date DESC
        `,
        values
    );


    // Step 4: Return booking records
    return NextResponse.json(result.rows);
}


// ========================================
// POST: Create a new booking
// ========================================

export async function POST(request: Request) {

    // Step 1: Check authentication
    const session = await getSession();

    if (!session) {
        return NextResponse.json(
            { error: "Sign in required." },
            { status: 401 }
        );
    }


    // Step 2: Read incoming JSON data
    const body = await request.json();


    // Step 3: Extract booking information
    const equipmentId = Number(body.equipmentId);

    const farmerId =
        session.role === "farmer"
            ? Number(session.farmer_id)
            : Number(body.farmerId);

    const start = new Date(String(body.startDate));

    const end = new Date(String(body.endDate));


    // Step 4: Validate booking information
    if (
        !equipmentId ||
        !farmerId ||
        Number.isNaN(start.valueOf()) ||
        Number.isNaN(end.valueOf()) ||
        end < start
    ) {
        return NextResponse.json(
            {
                error: "Choose equipment, farmer, and a valid date range."
            },
            { status: 400 }
        );
    }


    // Step 5: Get PostgreSQL connection
    const client = await pool.connect();

    try {

        // Step 6: Start database transaction
        await client.query("BEGIN");


        // Step 7: Check equipment availability
        const equipment = await client.query<{
            daily_rate: string;
            status: string;
        }>(
            `
                SELECT
                    daily_rate,
                    status

                FROM equipment

                WHERE id = $1

                FOR UPDATE
            `,
            [equipmentId]
        );


        // Step 8: Reject unavailable equipment
        if (
            !equipment.rows[0] ||
            equipment.rows[0].status !== "available"
        ) {
            await client.query("ROLLBACK");

            return NextResponse.json(
                { error: "That equipment is not available." },
                { status: 409 }
            );
        }


        // Step 9: Check for overlapping bookings
        const overlap = await client.query(
            `
                SELECT id

                FROM bookings

                WHERE equipment_id = $1

                AND status IN (
                    'pending',
                    'confirmed',
                    'active'
                )

                AND start_date <= $3
                AND end_date >= $2

                LIMIT 1
            `,
            [
                equipmentId,
                start.toISOString().slice(0, 10),
                end.toISOString().slice(0, 10)
            ]
        );


        // Step 10: Reject overlapping dates
        if (overlap.rowCount) {

            await client.query("ROLLBACK");

            return NextResponse.json(
                { error: "Those dates overlap another booking." },
                { status: 409 }
            );
        }


        // Step 11: Calculate booking duration
        const days = Math.max(
            1,
            Math.ceil(
                (end.valueOf() - start.valueOf()) / 86400000
            ) + 1
        );


        // Step 12: Calculate total rental cost
        const amount =
            Number(equipment.rows[0].daily_rate) * days;


        // Step 13: Generate booking number
        const bookingNo =
            `BK-${Date.now().toString().slice(-9)}`;


        // Step 14: Insert booking into database
        const result = await client.query(
            `
                INSERT INTO bookings
                (
                    booking_no,
                    farmer_id,
                    equipment_id,
                    field_id,
                    start_date,
                    end_date,
                    total_amount,
                    notes
                )

                VALUES ($1, $2, $3, $4, $5, $6, $7, $8)

                RETURNING *
            `,
            [
                bookingNo,
                farmerId,
                equipmentId,
                body.fieldId ? Number(body.fieldId) : null,
                start.toISOString().slice(0, 10),
                end.toISOString().slice(0, 10),
                amount,
                String(body.notes ?? "")
            ]
        );


        // Step 15: Commit transaction
        await client.query("COMMIT");


        // Step 16: Return created booking
        return NextResponse.json(
            result.rows[0],
            { status: 201 }
        );


    } catch {

        // Undo database changes if something fails
        await client.query("ROLLBACK");

        return NextResponse.json(
            { error: "Could not create booking." },
            { status: 500 }
        );

    } finally {

        // Release database connection
        client.release();

    }
}
