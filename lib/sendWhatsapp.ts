type GraphResponse = {
  messages?: { id?: string }[];
  error?: { code?: number; error_subcode?: number };
};

function recipientNumber(value: string | undefined) {
  const number = value?.trim().replace(/^whatsapp:/i, "").replace(/[\s()+-]/g, "");
  if (!number || !/^[1-9]\d{7,14}$/.test(number)) {
    throw new Error("Set WHATSAPP_ADMIN_PHONE to an international phone number with country code.");
  }
  return number;
}

export function getDemoWhatsAppNumber() {
  return recipientNumber(process.env.WHATSAPP_ADMIN_PHONE);
}

class MetaSendError extends Error {
  constructor(public code?: number, public subcode?: number) {
    super(code === 131047
      ? "The WhatsApp service window is closed. Send a message to the Meta test number or configure an approved template."
      : `Meta WhatsApp request failed${code ? ` (code ${code}${subcode ? `/${subcode}` : ""})` : ""}. Check the Meta app configuration.`);
  }
}

async function sendToMeta(payload: Record<string, unknown>) {
  const token = process.env.META_WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneId = process.env.META_WHATSAPP_PHONE_NUMBER_ID?.trim();
  const version = process.env.META_GRAPH_API_VERSION?.trim() || "v27.0";
  if (!token || !phoneId || !/^\d+$/.test(phoneId) || !/^v\d+\.\d+$/.test(version)) {
    throw new Error("Configure META_WHATSAPP_ACCESS_TOKEN, META_WHATSAPP_PHONE_NUMBER_ID and a valid META_GRAPH_API_VERSION.");
  }
  let response: Response;
  try {
    response = await fetch(`https://graph.facebook.com/${version}/${phoneId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    });
  } catch {
    throw new Error("Could not reach Meta WhatsApp Cloud API.");
  }
  const result = await response.json().catch(() => null) as GraphResponse | null;
  const id = result?.messages?.[0]?.id;
  if (!response.ok || !id) {
    const code = result?.error?.code;
    const subcode = result?.error?.error_subcode;
    console.error("Meta WhatsApp send failed", { httpStatus: response.status, code, subcode });
    throw new MetaSendError(code, subcode);
  }
  return { id, status: "accepted" as const };
}

export async function sendWhatsAppMessage(to: string, message: string) {
  const recipient = recipientNumber(to);
  const text = message?.trim();
  if (!text || text.length > 4096) throw new Error("WhatsApp text must contain 1 to 4096 characters.");
  try {
    return await sendToMeta({
      messaging_product: "whatsapp",
      to: recipient,
      type: "text",
      text: { body: text },
    });
  } catch (error) {
    const name = process.env.META_WHATSAPP_TEMPLATE_NAME?.trim();
    if (!(error instanceof MetaSendError) || error.code !== 131047 || !name) throw error;
    return sendToMeta({
      messaging_product: "whatsapp",
      to: recipient,
      type: "template",
      template: {
        name,
        language: { code: process.env.META_WHATSAPP_TEMPLATE_LANGUAGE?.trim() || "en_US" },
        components: [{ type: "body", parameters: [{ type: "text", text: text.replace(/\s+/g, " ").slice(0, 900) }] }],
      },
    });
  }
}

// Meta's initial test template has no parameters.
export async function sendWhatsAppTestTemplate() {
  return sendToMeta({
    messaging_product: "whatsapp",
    to: getDemoWhatsAppNumber(),
    type: "template",
    template: { name: "hello_world", language: { code: "en_US" } },
  });
}
