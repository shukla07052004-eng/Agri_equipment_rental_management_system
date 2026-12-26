
import { NextRequest, NextResponse } from "next/server";
import {
  createSession,
  hashPassword,
  validPassword,
} from "@/lib/auth";
import { pool } from "@/lib/db";


export async function POST(request: NextRequest) {
  // Get request body
  const Url = request.nextUrl
  const body = await request.json().catch(() => null);
  const role =
        Url.searchParams.get("role");

  // Validate request data
  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "Invalid form data." },
      { status: 400 }
    );
  }

  // Extract form fields
  const fullName = String(body.fullName ?? "").trim();

  const email = String(body.email ?? "")
    .trim()
    .toLowerCase();

  const password = String(body.password ?? "");

  // Validate name and email
  if (
    !fullName ||
    !/^\S+@\S+\.\S+$/.test(email)
  ) {
    return NextResponse.json(
      { error: "Enter your name and a valid email." },
      { status: 400 }
    );
  }

  // Validate password strength
  if (!validPassword(password)) {
    return NextResponse.json(
      {
        error:
          "Use 9+ characters with uppercase, lowercase, and a symbol.",
      },
      { status: 400 }
    );
  }

  // Connect to database
  const client = await pool.connect();

  let userId: number;

  try {
    // Start database transaction
    await client.query("BEGIN");

    // Create user account
    const user = await client.query<{ id: string }>(
      `INSERT INTO users
        (full_name, email, password_hash, role)
       VALUES ($1, $2, $3, '$4')
       RETURNING *`,
      [
        fullName,
        email,
        hashPassword(password),
        role,
      ]
    );

    userId = Number(user.rows[0].id);

    // Create farmer profile
    await client.query(
      `INSERT INTO farmers
        (user_id, phone, village, farm_name)
       VALUES ($1, $2, $3, $4)`,
      [
        userId,
        String(body.phone ?? "").trim(),
        String(body.village ?? "").trim(),
        String(body.farmName ?? "").trim(),
      ]
    );

    // Save database changes
    await client.query("COMMIT");

    return NextResponse.json(
        {
          error:
            "farmer details saved successfully",
          data:user  
        },
        { status: 409 }
      );

  } catch (error) {
    // Undo database changes if something fails
    await client.query("ROLLBACK");

    // Handle duplicate email
    if (
      (error as { code?: string }).code === "23505"
    ) {
      return NextResponse.json(
        {
          error:
            "An account already exists for this email.",
        },
        { status: 409 }
      );
    }

    // Handle other registration errors
    console.error("Registration failed", error);

    return NextResponse.json(
      { error: "Could not create the account." },
      { status: 500 },
    );

  } finally {
    // Release database connection
    client.release();
  }

  // Create login session
  await createSession(userId!);

  // Return successful response
  return NextResponse.json(
    { ok: true },
    { status: 201 }
  );
}
