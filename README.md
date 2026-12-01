# TicketHub

An online ticketing marketplace. Buyers pay with Mobile Money or card and receive QR tickets. Organizers create events, sell tickets and check people in at the door.

**Stack:** Next.js (App Router, TypeScript, Tailwind) · Postgres · Drizzle ORM

## Status

Step 1 of the build plan is done:

- [x] Project setup
- [x] Database schema (users, organizers, events, ticket tiers, orders, tickets, payments, payouts, check-ins)
- [x] Events listing page (shows sample events until a database is connected)
- [ ] Login for buyers and organizers
- [ ] Event creation and event detail pages
- [ ] Checkout with Paystack, webhooks, ticket emails
- [ ] QR scanner page
- [ ] Organizer dashboard and platform admin
- [ ] Hubtel, Flutterwave, Stripe adapters and payouts

## Run it locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. With no database configured you will see sample events.

## Connect a database

1. Create a free Postgres database on [Supabase](https://supabase.com) or [Neon](https://neon.tech).
2. `cp .env.example .env.local` and paste the connection string into `DATABASE_URL`.
3. Create the tables and add demo data:

```bash
npx drizzle-kit migrate
npm run db:seed
```

(`drizzle-kit` and `tsx` read `.env` rather than `.env.local`, so either export `DATABASE_URL` in your shell for these two commands or also copy the file to `.env`.)

## Design rules we are following

- **Money is stored as integers** (pesewas), never decimals.
- **A ticket is only issued after the payment provider's webhook confirms payment.**
- **Stock is reserved while an order is pending** (`quantity_reserved`) and released when the order expires, so the last ticket can't be sold twice.
- **QR codes hold a random code**, checked server-side at the gate, so they can't be forged.
- **Payment providers sit behind one interface**, so Paystack, Hubtel, Flutterwave and Stripe can be added or swapped without touching the rest of the app.

## Project layout

```
src/app/          pages and API routes
src/db/schema.ts  database tables
src/db/seed.ts    demo data
src/lib/          shared helpers (money, events)
drizzle/          generated SQL migrations
```
