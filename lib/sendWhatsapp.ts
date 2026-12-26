import twilio from "twilio";

export async function sendWhatsAppMessage(phone: string, message: string) {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const sender = process.env.TWILIO_WHATSAPP_NUMBER?.trim();

  if (!accountSid || !authToken || !sender) {
    throw new Error("Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_WHATSAPP_NUMBER in .env.");
  }

  const number = phone
    .trim()
    .replace(/^whatsapp:/i, "")
    .replace(/[\s()-]/g, "");
  const recipient = number.startsWith("00") ? `+${number.slice(2)}` : number;
  if (!/^\+[1-9]\d{7,14}$/.test(recipient)) {
    throw new Error("Enter the recipient phone number in international format, for example +919876543210.");
  }
  if (!message.trim()) throw new Error("Message cannot be empty.");

  const fromNumber = sender.replace(/^whatsapp:/i, "").replace(/[\s()-]/g, "");
  if (!/^\+[1-9]\d{7,14}$/.test(fromNumber)) {
    throw new Error("TWILIO_WHATSAPP_NUMBER must be an international number, such as whatsapp:+14155238886.");
  }

  const client = twilio(accountSid, authToken);
  return client.messages.create({
    from: `whatsapp:${fromNumber}`,
    to: `whatsapp:${recipient}`,
    body: message.trim(),
  });
}
