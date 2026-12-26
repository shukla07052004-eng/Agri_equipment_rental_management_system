import { NextResponse } from "next/server";
import { createSession, verifyPassword } from "@/lib/auth";
import { query } from "@/lib/db";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");
  if (!email || !password) return NextResponse.json({ error: "Enter your email and password." }, { status: 400 });
  const result = await query<{ id: string; password_hash: string }>("SELECT id,password_hash FROM users WHERE email=$1 LIMIT 1", [email]);
  const user = result.rows[0];
  if (!user || !verifyPassword(password, user.password_hash)) return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
  await createSession(Number(user.id));
  return NextResponse.json({ ok: true });
}
