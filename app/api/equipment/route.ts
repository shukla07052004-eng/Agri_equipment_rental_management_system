
import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";


// ========================================
// GET: Fetch all equipment
// ========================================

export async function GET() {

    // Step 1: Check user authentication
    const session = await getSession();

    // Step 2: Reject unauthenticated users
    if (!session) {
        return NextResponse.json(
            { error: "Sign in required." },
            { status: 401 }
        );
    }

    // Step 3: Fetch equipment from PostgreSQL
    const result = await query(`
        SELECT
            id,
            name,
            category,
            model,
            description,
            daily_rate,
            status,
            location

        FROM equipment

        ORDER BY created_at DESC
    `);

    // Step 4: Return equipment records
    return NextResponse.json(result.rows);
}


// ========================================
// POST: Register new equipment
// ========================================

export async function POST(request: Request) {

    // Step 1: Check user session
    const session = await getSession();

    // Step 2: Only staff members can add equipment
    if (!session || session.role === "farmer") {
        return NextResponse.json(
            { error: "Staff access required." },
            { status: 403 }
        );
    }

    // Step 3: Read incoming JSON data
    const body = await request.json();


    // Step 4: Extract form values
    const name = String(body.name ?? "").trim();

    const category = String(body.category ?? "").trim();

    const dailyRate = Number(body.dailyRate);


    // Step 5: Validate input
    if (
        !name ||
        !category ||
        !Number.isFinite(dailyRate) ||
        dailyRate < 0
    ) {
        return NextResponse.json(
            {
                error: "Enter equipment name, category, and a valid rate."
            },
            { status: 400 }
        );
    }


    // Step 6: Insert equipment into PostgreSQL
    const result = await query(
        `
            INSERT INTO equipment
            (
                name,
                category,
                model,
                description,
                daily_rate,
                location
            )

            VALUES ($1, $2, $3, $4, $5, $6)

            RETURNING *
        `,
        [
            name,
            category,
            String(body.model ?? ""),
            String(body.description ?? ""),
            dailyRate,
            String(body.location ?? "")
        ]
    );


    // Step 7: Return newly created equipment record
    return NextResponse.json(
        result.rows[0],
        { status: 201 }
    );
}
