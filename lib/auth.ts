import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { query } from "@/lib/db";

const COOKIE = "fieldshare_session";
const WEEK = 7 * 24 * 60 * 60 * 1000;

export type SessionUser = {
  id: string;
  full_name: string;
  email: string;
  role: "admin" | "owner" | "staff" | "farmer";
  farmer_id: string | null;
};

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

export function verifyPassword(password: string, stored: string) {
  const [salt, expected] = stored.split(":");
  if (!salt || !expected) return false;
  const actual = scryptSync(password, salt, 64);
  const expectedBytes = Buffer.from(expected, "hex");
  return actual.length === expectedBytes.length && timingSafeEqual(actual, expectedBytes);
}

export function validPassword(password: string) {
  return (
    password.length >= 9 && /[a-z]/.test(password) && /[A-Z]/.test(password) && /[^A-Za-z0-9]/.test(password)
  );
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(Date.now() + WEEK);
  await query("INSERT INTO sessions (token_hash,user_id,expires_at) VALUES ($1,$2,$3)", [
    tokenHash,
    userId,
    expiresAt,
  ]);
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.SESSION_COOKIE_SECURE === "true",
    path: "/",
    expires: expiresAt,
  });
}

export async function getSession(): Promise<SessionUser | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const result = await query<SessionUser>(
    `SELECT u.id,u.full_name,u.email,u.role,f.id AS farmer_id
     FROM sessions s JOIN users u ON u.id=s.user_id
     LEFT JOIN farmers f ON f.user_id=u.id
     WHERE s.token_hash=$1 AND s.expires_at>NOW() LIMIT 1`,
    [tokenHash],
  );
  return result.rows[0] ?? null;
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token)
    await query("DELETE FROM sessions WHERE token_hash=$1", [
      createHash("sha256").update(token).digest("hex"),
    ]);
  jar.delete(COOKIE);
}
