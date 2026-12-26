import { randomBytes, scryptSync } from "node:crypto";
import pg from "pg";
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL ?? process.env.SQL_URI });
const email = (process.env.ADMIN_EMAIL || "admin@fieldshare.local").trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || "Fieldshare!2026";
const salt = randomBytes(16).toString("hex");
const passwordHash = `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
try {
  await pool.query("INSERT INTO users (full_name,email,password_hash,role) VALUES ('Fieldshare Admin',$1,$2,'admin') ON CONFLICT (email) DO NOTHING", [email, passwordHash]);
  console.log(`Admin ready: ${email}`);
} finally { await pool.end(); }
