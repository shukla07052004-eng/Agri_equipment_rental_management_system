import { readFile } from "node:fs/promises";
import pg from "pg";
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL ?? process.env.SQL_URI });
try {
  const existingUsers = await pool.query(
    "SELECT to_regclass('public.users') IS NOT NULL AS exists"
  );

  if (existingUsers.rows[0].exists) {
    await pool.query(
      "ALTER TABLE users ADD COLUMN IF NOT EXISTS phone TEXT"
    );
    const idColumn = await pool.query(
      "SELECT data_type FROM information_schema.columns WHERE table_schema='public' AND table_name='users' AND column_name='id'"
    );
    const userIdType = ({ bigint: "BIGINT", integer: "INTEGER", uuid: "UUID" })[
      idColumn.rows[0]?.data_type
    ];
    if (!userIdType) throw new Error("Unsupported users.id type for sessions.");
    await pool.query(`
      CREATE TABLE IF NOT EXISTS sessions (
        token_hash CHAR(64) PRIMARY KEY,
        user_id ${userIdType} NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at TIMESTAMPTZ NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);
    await pool.query(
      "CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id)"
    );
    console.log("Existing database base tables are ready.");
  } else {
    const schema = await readFile(
      new URL("../model/schema.sql", import.meta.url),
      "utf8"
    );
    await pool.query(schema);
    console.log("Database schema is ready.");
  }
  const upgrade = await readFile(new URL("../model/upgrade.sql", import.meta.url), "utf8");
  await pool.query(upgrade);
  console.log("Rental workflows are ready.");
} finally { await pool.end(); }
