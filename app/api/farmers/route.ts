import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";

export async function POST(request: Request) {
  const user = await getSession();
  if (!user || user.role === "farmer") return NextResponse.json({ error: "Staff access required." }, { status: 403 });
  const body = await request.json().catch(() => null);
  const fullName = String(body?.fullName ?? "").trim();
  const phone = String(body?.phone ?? "").trim();
  const village = String(body?.village ?? "").trim();
  if (!fullName || !phone || !village) return NextResponse.json({ error: "Enter farmer name, phone and village." }, { status: 400 });
  try {
    const existing = await query("SELECT 1 FROM farmers WHERE phone=$1 LIMIT 1", [phone]);
    if (existing.rowCount) return NextResponse.json({ error: "That phone number is already in the farmer directory." }, { status: 409 });
    const result = await query(`INSERT INTO farmers (phone,village,farm_name) VALUES ($1,$2,$3) RETURNING id`, [phone, village, String(body?.farmName ?? fullName).trim()]);
    return NextResponse.json({ id: result.rows[0].id }, { status: 201 });
  } catch (error) {
    if ((error as { code?: string }).code === "23505") return NextResponse.json({ error: "A farmer with that phone number already exists." }, { status: 409 });
    return NextResponse.json({ error: "Could not save farmer." }, { status: 500 });
  }
}


