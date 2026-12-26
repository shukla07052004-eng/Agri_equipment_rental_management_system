import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";

export async function GET() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const result = await query(
    "SELECT * FROM notifications WHERE user_id=$1 OR farmer_id=$2 ORDER BY created_at DESC LIMIT 30",
    [user.id, user.farmer_id],
  );
  return NextResponse.json(result.rows);
}

export async function PATCH(request: Request) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const body = await request.json().catch(() => null);
  const id = Number(body?.id);
  if (!id) return NextResponse.json({ error: "Choose a notification." }, { status: 400 });
  const result = await query(
    "UPDATE notifications SET read_at=NOW() WHERE id=$1 AND (user_id=$2 OR farmer_id=$3) RETURNING id",
    [id, user.id, user.farmer_id],
  );
  return result.rowCount
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ error: "Notification not found." }, { status: 404 });
}
