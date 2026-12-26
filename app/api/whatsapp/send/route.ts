
import { NextResponse } from "next/server";
import { sendWhatsAppMessage } from "@/lib/sendWhatsapp";
import { getSession } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const user = await getSession();
    if (!user || !["staff", "owner", "admin"].includes(user.role)) {
      return NextResponse.json(
        { error: "Sign in with a staff or equipment owner account to send WhatsApp messages." },
        { status: 403 },
      );
    }

    const body = await request.json();

    const phone = String(body.phone ?? "").trim();
    const message = String(body.message ?? "").trim();

    if (!phone || !message) {
      return NextResponse.json(
        { error: "Phone and message are required." },
        { status: 400 }
      );
    }

    const result = await sendWhatsAppMessage(phone, message);

    return NextResponse.json({
      success: true,
      sid: result.sid,
      status: result.status,
    });
  } catch (error) {
    console.error("WhatsApp error:", error);

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to send WhatsApp message." },
      { status: 502 }
    );
  }
}
