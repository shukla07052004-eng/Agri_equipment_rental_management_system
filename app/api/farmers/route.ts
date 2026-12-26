import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { pool, query } from "@/lib/db";

export async function POST(request: Request) {
  const user = await getSession();
  if (!user || user.role === "farmer")
    return NextResponse.json({ error: "Staff access required." }, { status: 403 });
  const body = await request.json().catch(() => null);
  const fullName = String(body?.fullName ?? "").trim();
  const phone = String(body?.phone ?? "").trim();
  const village = String(body?.village ?? "").trim();
  if (!fullName || !phone || !village)
    return NextResponse.json({ error: "Enter farmer name, phone and village." }, { status: 400 });
  try {
    const existing = await query("SELECT 1 FROM farmers WHERE phone=$1 LIMIT 1", [phone]);
    if (existing.rowCount)
      return NextResponse.json(
        { error: "That phone number is already in the farmer directory." },
        { status: 409 },
      );
    const result = await query(
      `INSERT INTO farmers (phone,village,farm_name) VALUES ($1,$2,$3) RETURNING id`,
      [phone, village, String(body?.farmName ?? fullName).trim()],
    );
    return NextResponse.json({ id: result.rows[0].id }, { status: 201 });
  } catch (error) {
    if ((error as { code?: string }).code === "23505")
      return NextResponse.json({ error: "A farmer with that phone number already exists." }, { status: 409 });
    return NextResponse.json({ error: "Could not save farmer." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const user = await getSession();
  if (!user || user.role === "farmer")
    return NextResponse.json({ error: "Staff access required." }, { status: 403 });
  const body = await request.json().catch(() => null);
  const id = Number(body?.id);
  const fullName = String(body?.fullName ?? "").trim();
  const phone = String(body?.phone ?? "").trim();
  const village = String(body?.village ?? "").trim();
  const farmName = String(body?.farmName ?? "").trim();
  if (!Number.isSafeInteger(id) || id <= 0 || !fullName || !phone || !village)
    return NextResponse.json(
      { error: "Enter farmer name, phone, village and a valid record." },
      { status: 400 },
    );
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query("SELECT user_id FROM farmers WHERE id=$1 FOR UPDATE", [id]);
    if (!result.rows[0]) throw new Error("Farmer not found.");
    const duplicate = await client.query("SELECT 1 FROM farmers WHERE phone=$1 AND id<>$2", [phone, id]);
    if (duplicate.rowCount) throw new Error("That phone number already belongs to another farmer.");
    await client.query("UPDATE farmers SET phone=$2,village=$3,farm_name=$4 WHERE id=$1", [
      id,
      phone,
      village,
      farmName || fullName,
    ]);
    if (result.rows[0].user_id)
      await client.query("UPDATE users SET full_name=$2,phone=$3 WHERE id=$1", [
        result.rows[0].user_id,
        fullName,
        phone,
      ]);
    await client.query("COMMIT");
    return NextResponse.json({ ok: true });
  } catch (error) {
    await client.query("ROLLBACK");
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not update farmer." },
      { status: 400 },
    );
  } finally {
    client.release();
  }
}
