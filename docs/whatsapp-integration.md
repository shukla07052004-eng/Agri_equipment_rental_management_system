# WhatsApp integration

This project uses the existing Twilio WhatsApp connection. Keep credentials on the server; the browser must call the app API and must never create a Twilio client.

## Existing integration points

- `lib/sendWhatsapp.ts` validates the recipient and sender, then calls Twilio.
- `lib/notification.ts` builds Hindi booking approval and rejection messages.
- `app/api/bookings/route.ts` calls those helpers after the booking transaction commits. A provider failure does not undo the booking update; the response includes `whatsappSent: false` and the server logs the provider error.
- `app/api/whatsapp/send/route.ts` is the authenticated endpoint for an admin, owner, or staff member to send a manually composed message.

## Server configuration

Add these values to the local `.env` file and to the deployment's server environment. Do not commit real credentials or send them in chat.

```dotenv
TWILIO_ACCOUNT_SID=AC...
TWILIO_AUTH_TOKEN=...
TWILIO_WHATSAPP_NUMBER=+14155238886
```

`TWILIO_WHATSAPP_NUMBER` may also include the `whatsapp:` prefix. Farmer phone numbers must be in international format, such as `+919876543210`. Restart the Next.js server after changing environment variables.

## Booking messages

When staff approves or rejects a pending booking, the API first saves the status and the in-app notification in PostgreSQL. It then calls `notifyBookingConfirmed` or `notifyBookingRejected`. Approval messages include the farmer, machine, booking date, amount, and booking number. Rejection messages include the farmer, machine, date, and booking number.

The endpoint response is still successful when PostgreSQL has saved the decision but Twilio cannot deliver the message. In that case, check the server log and Twilio configuration; do not repeat the booking decision. The booking review guard prevents a second review of the same request.

## Manual send API

`POST /api/whatsapp/send` requires a signed-in admin, owner, or staff session and JSON with `phone` and `message`:

```json
{
  "phone": "+919876543210",
  "message": "Namaste, aapki booking ki jankari yahan hai."
}
```

The endpoint returns a Twilio message SID and status on success. It returns `400` for missing/invalid message details, `403` when the session lacks a permitted role, and `502` when the provider call fails.

## Safe verification

Use a Twilio sandbox or approved test sender and a number that has opted in. First verify the configured sender with Twilio, then test the manual endpoint with a staff session. For booking-triggered verification, create a test booking and approve or reject it; confirm the booking status and in-app notification even if delivery fails. Never run a send test with an unconsenting farmer's number.

The booking approval/rejection events are wired here. If WhatsApp messages are later needed for job completion, tool returns, payment reminders, or breakdowns, add small message helpers in `lib/notification.ts` and call them after the relevant database transaction commits in the matching API route.
