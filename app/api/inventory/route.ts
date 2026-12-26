import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { pool, query } from "@/lib/db";

export async function GET() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const result = await query(
    "SELECT *,quantity<=reorder_level low_stock FROM spare_parts ORDER BY quantity<=reorder_level DESC,name",
  );
  return NextResponse.json(result.rows);
}

export async function POST(request: Request) {
  const user = await getSession();
  if (!user || user.role === "farmer")
    return NextResponse.json({ error: "Staff access required." }, { status: 403 });
  const body = await request.json().catch(() => null);
  const action = String(body?.action ?? "add");
  const quantity = Math.floor(Number(body?.quantity));
  if (!quantity || quantity < 1)
    return NextResponse.json({ error: "Enter a quantity of at least one." }, { status: 400 });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    if (action === "add") {
      const name = String(body.name ?? "").trim();
      if (!name) throw new Error("Enter a part name.");
      await client.query(
        `INSERT INTO spare_parts (name,machine_category,quantity,reorder_level,unit_cost)
        VALUES ($1,$2,$3,$4,$5) ON CONFLICT (name) DO UPDATE SET quantity=spare_parts.quantity+EXCLUDED.quantity,unit_cost=EXCLUDED.unit_cost,updated_at=NOW()`,
        [
          name,
          String(body.machineCategory ?? ""),
          quantity,
          Number(body.reorderLevel || 1),
          Number(body.unitCost || 0),
        ],
      );
    } else if (action === "use") {
      const partId = Number(body.partId);
      const part = await client.query(
        "UPDATE spare_parts SET quantity=quantity-$2,updated_at=NOW() WHERE id=$1 AND quantity >= $2 RETURNING id",
        [partId, quantity],
      );
      if (!part.rowCount) throw new Error("Not enough stock for that part.");
      await client.query("INSERT INTO part_usage (part_id,maintenance_id,quantity) VALUES ($1,$2,$3)", [
        partId,
        body.maintenanceId || null,
        quantity,
      ]);
    } else throw new Error("Choose add or use stock.");
    await client.query("COMMIT");
    return NextResponse.json({ ok: true });
  } catch (error) {
    await client.query("ROLLBACK");
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not update stock." },
      { status: 400 },
    );
  } finally {
    client.release();
  }
}
