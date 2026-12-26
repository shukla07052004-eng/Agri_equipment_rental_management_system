# Fieldshare

Fieldshare is the Next.js app for farm equipment rentals. It uses PostgreSQL for farmers, fields, equipment, bookings, workers, maintenance, and payments.

## Run locally

1. Start PostgreSQL with `docker compose up -d db`.
2. Install packages with `npm install`.
3. Set `SQL_URI` in `.env` to the database from `docker-compose.yml`.
4. Run `npm run db:setup` and `npm run db:seed`.
5. Start the app with `npm run dev` and open `http://localhost:3000`.

The seeded local admin is `admin@fieldshare.local` / `Fieldshare!2026`. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env` before seeding to choose different credentials. New users start at `/Role`, select their role, then complete sign-up.

See [WhatsApp integration](docs/whatsapp-integration.md) for server configuration and the booking notification hooks.
