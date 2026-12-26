
import { NextResponse } from "next/server";
import {
  createSession,
  verifyPassword,
} from "@/lib/auth";
import { query } from "@/lib/db";

export async function POST(request: Request) {
  // Get request body
  const body = await request.json().catch(() => null);

  // Extract and validate credentials
  const email = String(body?.email ?? "")
    .trim()
    .toLowerCase();

  const password = String(body?.password ?? "");

  if (!email || !password) {
    return NextResponse.json(
      {
        error: "Enter your email and password.",
      },
      { status: 400 }
    );
  }

  // Find user in database
  const result = await query<{
    id: string;
    password_hash: string;
    role: string;
  }>(
    `SELECT id, password_hash, role
     FROM users
     WHERE email=$1
     LIMIT 1`,
    [email]
  );

  const user = result.rows[0];

  // Verify user credentials
  if (
    !user ||
    !verifyPassword(password, user.password_hash)
  ) {
    return NextResponse.json(
      {
        error: "Email or password is incorrect.",
      },
      { status: 401 }
    );
  }

  // Create user session
  await createSession(Number(user.id));

  // Return success response
  return NextResponse.json({
    ok: true,
    role: user.role,
  });
}
