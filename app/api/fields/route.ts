
import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";


// ========================================
// GET: Fetch all field records
// ========================================

export async function GET() {

    const session = await getSession();

    // Check authentication
    if (!session) {
        return NextResponse.json(
            { error: "Sign in required." },
            { status: 401 }
        );
    }

    // Fetch fields with farmer information
    const result = await query(
        `
            SELECT
                x.id,
                x.name,
                x.village,
                x.area_acres,
                x.crop,
                x.notes,

                COALESCE(u.full_name, 'Farmer') AS farmer_name

            FROM fields x

            LEFT JOIN farmers f
                ON f.id = x.farmer_id

            LEFT JOIN users u
                ON u.id = f.user_id

            ${
                session.role === "farmer"
                    ? "WHERE x.farmer_id = $1"
                    : ""
            }

            ORDER BY x.name
        `,
        session.role === "farmer"
            ? [session.farmer_id]
            : []
    );

    // Return records
    return NextResponse.json(result.rows);
}


// ========================================
// POST: Create a new field
// ========================================

export async function POST(request: Request) {

    const session = await getSession();

    // Check farmer profile
    if (!session?.farmer_id) {
        return NextResponse.json(
            { error: "A farmer profile is required." },
            { status: 403 }
        );
    }

    // Read request body
    const body = await request.json();

    // Extract values
    const name = String(body.name ?? "").trim();

    const village = String(body.village ?? "").trim();

    const acres = Number(body.areaAcres);


    // Validate input
    if (
        !name ||
        !Number.isFinite(acres) ||
        acres < 0
    ) {
        return NextResponse.json(
            {
                error: "Enter a field name and a valid acreage."
            },
            { status: 400 }
        );
    }


    // Insert new field into database
    const result = await query(
        `
            INSERT INTO fields
            (
                farmer_id,
                name,
                village,
                area_acres,
                crop,
                notes
            )

            VALUES ($1, $2, $3, $4, $5, $6)

            RETURNING id
        `,
        [
            session.farmer_id,
            name,
            village,
            acres,
            String(body.crop ?? ""),
            String(body.notes ?? "")
        ]
    );


    // Return created field ID
    return NextResponse.json(
        { id: result.rows[0].id },
        { status: 201 }
    );
}
