# Dharti Meta WhatsApp Cloud API

All notifications use the single verified recipient in `WHATSAPP_ADMIN_PHONE`. Booking creation, review, scheduling, jobs, payments and maintenance call the shared Cloud API sender after saving changes. Farmer phone numbers remain in PostgreSQL and are not used as demo destinations. Sending failures do not roll back saved changes.

## Set up Meta

1. Open [Meta for Developers](https://developers.facebook.com/) and log in with your Meta account. Create an app named **Dharti WhatsApp**.
2. Select the WhatsApp business messaging use case, or add the WhatsApp product in the app dashboard. Connect or create a Business Portfolio if prompted.
3. Open **WhatsApp → API Setup**. Select the provided test phone number. Copy the **Phone Number ID**, **WhatsApp Business Account ID**, and temporary access token.
4. Add your personal WhatsApp number as a test recipient and complete Meta's verification prompt. Use that number in `WHATSAPP_ADMIN_PHONE`.
5. Put the values in your local `.env` and restart the app.

```dotenv
META_WHATSAPP_ACCESS_TOKEN=your_temporary_token
META_WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id
META_WHATSAPP_BUSINESS_ACCOUNT_ID=your_business_account_id
META_GRAPH_API_VERSION=v27.0
WHATSAPP_ADMIN_PHONE=+919876543210
```

The business account ID is recorded for setup reference. Sending uses the phone number ID and token. Keep the token on the server and do not commit `.env`. Temporary tokens expire, so refresh the token in the dashboard when needed.

## First test

Sign in as staff or admin, open **Operations**, and click **Send WhatsApp test to registered number**. This sends Meta's `hello_world` test template. You can also use the Send message control in Meta's API Setup page. Check the recipient's WhatsApp inbox.

For ordinary booking alerts, send a message from the recipient's WhatsApp account to the test number first. Free-form messages require an open 24-hour customer service window. Outside that window, configure an approved template with one body text parameter using `META_WHATSAPP_TEMPLATE_NAME` and `META_WHATSAPP_TEMPLATE_LANGUAGE`. Without one, the app reports the window error and keeps the booking saved. The default test template cannot carry booking details.

Meta's test number sends only to recipients added and verified in API Setup. An accepted API response does not guarantee delivery. Check the Meta dashboard for delivery status. No inbound webhook is configured in this project.

## Manual API

Signed-in staff, owners and admins can POST `{"message":"Dharti update"}` to `/api/whatsapp/send`. The destination always comes from the server configuration. POST `{"mode":"test_template"}` to send the test template.

See the [official Cloud API overview](https://developers.facebook.com/documentation/business-messaging/whatsapp/overview).
