import { randomBytes, scryptSync } from "node:crypto";
import pg from "pg";
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL ?? process.env.SQL_URI });
const email = (process.env.ADMIN_EMAIL || "admin@fieldshare.local").trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || "Fieldshare!2026";
const salt = randomBytes(16).toString("hex");
const passwordHash = `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
try {
  await pool.query(
    "INSERT INTO users (full_name,email,password_hash,role) VALUES ('Fieldshare Admin',$1,$2,'admin') ON CONFLICT (email) DO NOTHING",
    [email, passwordHash],
  );
  const equipment = await pool.query("SELECT COUNT(*)::int count FROM equipment");
  if (!equipment.rows[0].count) {
    const machines = [
      ...Array.from({ length: 8 }, (_, i) => [
        `Tractor + Rotavator ${String(i + 1).padStart(2, "0")}`,
        "Tractor + Rotavator",
        0,
        1000,
        0,
        0,
      ]),
      ...Array.from({ length: 5 }, (_, i) => [
        `Seed Drill ${String(i + 1).padStart(2, "0")}`,
        "Seed Drill",
        0,
        0,
        900,
        0,
      ]),
      ...Array.from({ length: 2 }, (_, i) => [
        `Combine Harvester ${String(i + 1).padStart(2, "0")}`,
        "Combine Harvester",
        0,
        0,
        2000,
        0,
      ]),
      ...Array.from({ length: 2 }, (_, i) => [
        `Straw Reaper ${String(i + 1).padStart(2, "0")}`,
        "Straw Reaper",
        0,
        0,
        900,
        0,
      ]),
      ...Array.from({ length: 4 }, (_, i) => [
        `Battery Sprayer ${String(i + 1).padStart(2, "0")}`,
        "Small Tools - Sprayer",
        300,
        0,
        0,
        1000,
      ]),
      ...Array.from({ length: 4 }, (_, i) => [
        `Water Pump ${String(i + 1).padStart(2, "0")}`,
        "Small Tools - Pump",
        300,
        0,
        0,
        1000,
      ]),
    ];
    for (const [name, category, daily, hourly, acre, deposit] of machines) {
      await pool.query(
        "INSERT INTO equipment (name,category,daily_rate,hourly_rate,acre_rate,deposit_amount,location) VALUES ($1,$2,$3,$4,$5,$6,'Dharti Depot')",
        [name, category, daily, hourly, acre, deposit],
      );
    }
  }
  const workers = await pool.query("SELECT COUNT(*)::int count FROM workers");
  if (!workers.rows[0].count) {
    for (let i = 1; i <= 10; i++) {
      await pool.query(
        "INSERT INTO workers (worker_name,role,phone,salary,join_date) VALUES ($1,$2,$3,$4,CURRENT_DATE)",
        [
          `Operator ${String(i).padStart(2, "0")}`,
          "Machine Operator",
          `90000000${String(i).padStart(2, "2")}`,
          9000,
        ],
      );
    }
  }
  console.log(`Admin ready: ${email}`);
  console.log("Demo fleet and 10 operators are ready.");
} finally {
  await pool.end();
}
