import { NextResponse } from "next/server";
import { createSession, hashPassword, validPassword } from "@/lib/auth";
import { pool } from "@/lib/db";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid form data." }, { status: 400 });
  const fullName = String(body.fullName ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  if (!fullName || !/^\S+@\S+\.\S+$/.test(email)) return NextResponse.json({ error: "Enter your name and a valid email." }, { status: 400 });
  if (!validPassword(password)) return NextResponse.json({ error: "Use 9+ characters with uppercase, lowercase, and a symbol." }, { status: 400 });

  const client = await pool.connect();
  let userId: number;
  try {
    await client.query("BEGIN");
    const user = await client.query<{ id: string }>(
      "INSERT INTO users (full_name,email,password_hash,role) VALUES ($1,$2,$3,'farmer') RETURNING id",
      [fullName, email, hashPassword(password)]);
    userId = Number(user.rows[0].id);
    await client.query("INSERT INTO farmers (user_id,phone,village,farm_name) VALUES ($1,$2,$3,$4)", [userId, String(body.phone ?? "").trim(), String(body.village ?? "").trim(), String(body.farmName ?? "").trim()]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    if ((error as { code?: string }).code === "23505") return NextResponse.json({ error: "An account already exists for this email." }, { status: 409 });
    console.error("Registration failed", error);
    return NextResponse.json({ error: "Could not create the account." }, { status: 500 });
  } finally {
    client.release();
  }
  await createSession(userId!);
  return NextResponse.json({ ok: true }, { status: 201 });
}
