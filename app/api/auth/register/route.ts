import { NextRequest, NextResponse } from "next/server";
import { createSession, hashPassword, validPassword } from "@/lib/auth";
import { pool } from "@/lib/db";

const roles = new Set(["farmer", "owner", "admin", "staff"]);

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid form data." }, { status: 400 });
  }

  const fullName = String(body.fullName ?? "").trim();
  const email = String(body.email ?? "")
    .trim()
    .toLowerCase();
  const phone = String(body.phone ?? "").trim();
  const password = String(body.password ?? "");
  const requestedRole = String(body.role ?? request.nextUrl.searchParams.get("role") ?? "")
    .trim()
    .toLowerCase();
  const role = requestedRole === "worker" ? "staff" : requestedRole;
  const village = String(body.village ?? "").trim();
  const businessName = String(body.farmName ?? "").trim();

  if (!fullName || !/^\S+@\S+\.\S+$/.test(email)) {
    return NextResponse.json({ error: "Enter your name and a valid email." }, { status: 400 });
  }
  if (!phone || phone.length > 20) {
    return NextResponse.json({ error: "Enter a valid phone number (up to 20 characters)." }, { status: 400 });
  }
  if (!roles.has(role)) {
    return NextResponse.json({ error: "Choose a valid account role." }, { status: 400 });
  }
  if (!validPassword(password)) {
    return NextResponse.json(
      { error: "Use 9+ characters with uppercase, lowercase, and a symbol." },
      { status: 400 },
    );
  }

  const client = await pool.connect();
  let userId: string;
  try {
    await client.query("BEGIN");
    const user = await client.query<{ id: string }>(
      `INSERT INTO users (full_name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [fullName, email, phone, hashPassword(password), role],
    );
    userId = user.rows[0].id;

    if (role === "farmer") {
      const existing = await client.query<{ id: string; user_id: string | null }>(
        "SELECT id,user_id FROM farmers WHERE phone=$1 ORDER BY id LIMIT 1 FOR UPDATE",
        [phone],
      );
      if (existing.rows[0]?.user_id)
        throw new Error("An account is already linked to that farmer phone number.");
      if (existing.rows[0])
        await client.query(
          "UPDATE farmers SET user_id=$1,village=COALESCE(NULLIF($2,''),village),farm_name=COALESCE(NULLIF($3,''),farm_name) WHERE id=$4",
          [userId, village, businessName, existing.rows[0].id],
        );
      else
        await client.query("INSERT INTO farmers (user_id,phone,village,farm_name) VALUES ($1,$2,$3,$4)", [
          userId,
          phone,
          village,
          businessName,
        ]);
    } else if (role === "staff") {
      await client.query("UPDATE workers SET user_id=$1 WHERE phone=$2 AND user_id IS NULL", [userId, phone]);
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    if (error instanceof Error && error.message.includes("already linked"))
      return NextResponse.json({ error: error.message }, { status: 409 });
    if ((error as { code?: string }).code === "23505") {
      return NextResponse.json(
        { error: "An account already exists with that email or phone number." },
        { status: 409 },
      );
    }
    console.error("Registration failed", error);
    return NextResponse.json({ error: "Could not create the account." }, { status: 500 });
  } finally {
    client.release();
  }

  try {
    await createSession(userId);
  } catch (error) {
    console.error("Could not create registration session", error);
    return NextResponse.json({ error: "Account created. Please sign in to continue." }, { status: 201 });
  }

  return NextResponse.json({ ok: true, role }, { status: 201 });
}
