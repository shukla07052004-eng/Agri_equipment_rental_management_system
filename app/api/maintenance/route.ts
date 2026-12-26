
import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { pool, query } from "@/lib/db";


// ========================================
// GET: Fetch all maintenance records
// ========================================

export async function GET() {

    // Step 1: Check whether the user is logged in
    const session = await getSession();

    // Step 2: Reject unauthenticated users
    if (!session) {
        return NextResponse.json(
            { error: "Sign in required." },
            { status: 401 }
        );
    }

    // Step 3: Fetch maintenance records from database
    const result = await query(`
        SELECT
            m.id,
            m.summary,
            m.scheduled_date,
            m.completed_date,
            m.cost,
            m.status,
            e.name AS equipment_name

        FROM maintenance m

        JOIN equipment e
            ON e.id = m.equipment_id

        ORDER BY m.scheduled_date DESC
    `);

    // Step 4: Send records as JSON response
    return NextResponse.json(result.rows);
}


// ========================================
// POST: Schedule new maintenance
// ========================================

export async function POST(request: Request) {

    // Step 1: Check user session
    const session = await getSession();

    // Step 2: Only staff can schedule maintenance
    if (!session || session.role === "farmer") {
        return NextResponse.json(
            { error: "Staff access required." },
            { status: 403 }
        );
    }

    // Step 3: Read incoming JSON data
    const body = await request.json();

    // Step 4: Extract and validate input values
    const equipmentId = Number(body.equipmentId);

    const summary = String(body.summary ?? "").trim();

    const date = String(body.scheduledDate ?? "");


    // Step 5: Validate required fields
    if (
        !equipmentId ||
        !summary ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
        return NextResponse.json(
            {
                error: "Choose equipment, add a task, and set a date."
            },
            { status: 400 }
        );
    }


    // Step 6: Connect to PostgreSQL
    const client = await pool.connect();

    try {

        // Step 7: Start database transaction
        await client.query("BEGIN");


        // Step 8: Insert maintenance record
        const result = await client.query(
            `
                INSERT INTO maintenance
                (
                    equipment_id,
                    summary,
                    scheduled_date,
                    cost
                )

                VALUES ($1, $2, $3, $4)

                RETURNING id
            `,
            [
                equipmentId,
                summary,
                date,
                Number(body.cost || 0)
            ]
        );


        // Step 9: Update equipment status
        await client.query(
            `
                UPDATE equipment
                SET status = 'maintenance'
                WHERE id = $1
            `,
            [equipmentId]
        );


        // Step 10: Save transaction
        await client.query("COMMIT");


        // Step 11: Return success response
        return NextResponse.json(
            { id: result.rows[0].id },
            { status: 201 }
        );


    } catch {

        // Step 12: Undo changes if something fails
        await client.query("ROLLBACK");

        return NextResponse.json(
            { error: "Could not schedule maintenance." },
            { status: 500 }
        );

    } finally {

        // Step 13: Release database connection
        client.release();

    }
}
