# Digital product store

Next.js + React storefront with a landing page and checkout for each product, and an admin dashboard.

    npm install
    cp .env.example .env.local   # then fill in ADMIN_PASSWORD and SESSION_SECRET
    npm run dev                  # store: http://localhost:3000   dashboard: /admin

## Dashboard (`/admin`)

- **Dashboard:** revenue, orders and customers for any date range, with a chart and recent activity.
- **Orders and Customers:** every checkout is saved, then opened in WhatsApp. Search orders and mark them paid, delivered or cancelled.
- **Categories and Reports:** manage categories; see sales by product and orders by status.
- **Courier:** manage courier companies. Products marked "Needs delivery by courier" ask for an address at checkout; add the courier and tracking number from the order popup.
- **Courier:** manage courier companies. Products marked "Needs delivery by courier" ask for an address at checkout; add the courier and tracking number from the order popup.
- **Products:** add, edit, hide or delete products, including each landing page.
- **Media:** upload (or link) images, edit names and alt text, and pick them for products and the logo.
- **Users and Profile:** add team members as Super Admin, Admin or Manager. Managers cannot delete, or open Users and Settings.
- **Settings:** logo, store name, WhatsApp number, home headline, services and footer pages.

## Data

Stored in SQLite at `.data/store.db` (back this file up). `data/seed/` only fills an empty database;
editing it later has no effect.

For serverless hosting such as Vercel the local file will not persist: create a Turso (libSQL)
database and set `DATABASE_URL` and `DATABASE_AUTH_TOKEN`.

## Images

With the Cloudinary cloud name, API key and secret in `.env.local`, uploads go to Cloudinary.
Without them they are saved in `.data/uploads` (back it up; it will not persist on serverless hosting).

## Tests and database changes

    npm test          # needs Node 22.18 or newer
    npm run typecheck

Database upgrades live in `lib/migrations.ts` and run automatically on first use. Add new ones at
the end of the list. Back up the database before upgrading a live shop.

## Going live

See [DEPLOY.md](DEPLOY.md).

## Limits

- No payment gateway or automatic file delivery: payment and delivery happen over WhatsApp.
- The owner password lives in `.env.local`; team members are managed in the dashboard. No customer accounts.
- Order and login rate limits are kept in memory, per server instance.
- Replace the sample products and policy text before going live.
