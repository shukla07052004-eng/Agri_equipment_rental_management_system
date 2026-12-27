import { NextResponse } from "next/server";
import { getDemoWhatsAppNumber, sendWhatsAppMessage, sendWhatsAppTestTemplate } from "@/lib/sendWhatsapp";
import { getSession } from "@/lib/auth";

export async function POST(request: Request) {
  const user = await getSession();
  if (!user) {
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  }
  if (!["staff", "owner", "admin"].includes(user.role)) {
    return NextResponse.json({ error: "Staff, owner or admin access required." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!message && body?.mode !== "test_template") {
    return NextResponse.json({ error: "Message is required." }, { status: 400 });
  }

  try {
    const result = body?.mode === "test_template"
      ? await sendWhatsAppTestTemplate()
      : await sendWhatsAppMessage(getDemoWhatsAppNumber(), message);
    return NextResponse.json({ success: true, messageId: result.id, status: result.status });
  } catch (error) {
    const message = error instanceof Error ? error.message : "WhatsApp send failed.";
    console.error("WhatsApp send failed:", message);
    return NextResponse.json(
      { error: message },
      { status: 502 },
    );
  }
}
