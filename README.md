# Digital product store

Next.js + React storefront with a landing page and checkout for each product, and an admin dashboard.

    npm install
    cp .env.example .env.local   # then fill in ADMIN_PASSWORD and SESSION_SECRET
    npm run dev                  # store: http://localhost:3000   dashboard: /admin

## Dashboard (`/admin`)

- **Overview and Orders:** every checkout is saved, then opened in WhatsApp. Mark orders paid, delivered or cancelled.
- **Products:** add, edit, hide or delete products, including each landing page.
- **Settings:** store name, WhatsApp number, home headline, categories, services and footer pages.

## Data

Stored in SQLite at `.data/store.db` (back this file up). `data/seed/` only fills an empty database;
editing it later has no effect.

For serverless hosting such as Vercel the local file will not persist: create a Turso (libSQL)
database and set `DATABASE_URL` and `DATABASE_AUTH_TOKEN`.

## Images

A product image can be a Cloudinary public ID, a full URL, or a file in `public/`. Add the
Cloudinary cloud name, API key and secret to `.env.local` to upload from the dashboard.

## Limits

- No payment gateway or automatic file delivery: payment and delivery happen over WhatsApp.
- One admin password; no separate user accounts.
- Order and login rate limits are kept in memory, per server instance.
- Replace the sample products and policy text before going live.
