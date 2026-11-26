# Project brief: digital product store

Give this whole document to an AI assistant, then state your goal in section 13.

## 1. What I am building

An online store for digital products (and optionally physical items) for customers in Bangladesh.
Prices are in BDT (৳). The storefront is mostly in Bengali, the dashboard in English.

- The storefront layout and per-product landing page are modelled on `digitalseba.shop`,
  using placeholder brand, products, text and artwork of my own.
- The admin dashboard's look is modelled on my other project, Bitoron.bd (written fresh, not copied).
- Customers order through a form; the order is saved and then sent to me on WhatsApp,
  where payment and delivery happen.

## 2. Repository and status

- GitHub: https://github.com/neotanvir/digitalsheba (**public**), branch `main`
- Latest commit: `ce6a19d` "Prepare the store for deployment on Vercel"
- Earlier: `1509255` dashboard, media, courier, users; `b6994f0` first version
- Runs locally on Windows 11; office folder `F:\Projects\digitalseba`; I also work from home
- Prepared for Vercel but **not deployed**

## 3. Tech stack

- Next.js 16.4 (App Router, server components, server actions, Turbopack)
- React 19.3, TypeScript 5.9, Node 20.9 or newer
- Plain CSS: `app/globals.css` (store), `app/admin/admin.css` (dashboard). No Tailwind
- `lucide-react` icons; fonts Hind Siliguri and Noto Serif Bengali through `next/font`
- SQLite through `@libsql/client`: local `.data/store.db`, or Turso when `DATABASE_URL` is set
- Images: Cloudinary (signed upload, no SDK) when keys are set, otherwise `.data/uploads`
- No ORM, no UI library, no test framework, no linter configured
- Commands: `npm run dev`, `npm run build`, `npm start`, `npm run typecheck`

## 4. Folder structure

    app/
      (store)/            home, cart checkout, FAQs / privacy / about
      step/[slug]/        product landing page and its checkout
      admin/              dashboard pages (products, categories, media, orders, courier,
                          customers, reports, users, profile, settings, login)
      actions/            server actions: order, admin, media, users
      media/[name]/       serves locally uploaded images
    components/           storefront components
    components/admin/     dashboard components
    lib/                  db, auth, password, rate-limit, media-store, analytics, types, utils
    data/seed/            sample data copied into an empty database once
    DEPLOY.md, README.md, .env.example

## 5. Routes

| Route | Purpose |
| --- | --- |
| `/` | Home |
| `/step/<slug>` | Product landing page |
| `/step/<slug>/checkout` | Checkout for one product |
| `/checkout` | Cart checkout |
| `/faqs`, `/privacy-policy`, `/about-us` | Text pages |
| `/admin` and subpages | Dashboard |
| `/media/<file>` | Local uploads |

All pages render per request (`force-dynamic`), so dashboard changes show immediately.

## 6. Storefront features

- Header with side menu and cart drawer; headline with scrolling categories
- "Today Special" row; product grid with category filter and Load More
- Services cards, contact banner, footer, floating WhatsApp button
- Cart and wishlist kept in the browser's local storage
- Landing page: hero, learning list, price and offer badge, optional picture gallery,
  "why buy", "who it is for", sticky order bar. Products without custom text get a generated page
- Checkout: name, email, phone, plus address when a product needs courier delivery

## 7. Dashboard features

- **Dashboard:** date range picker, revenue / orders / average value / customers with comparison,
  six-month revenue chart, recent orders, waiting for payment, top products, recent customers
- **Products:** search, filters, bulk show / hide / delete, full landing page editor,
  main image and up to 8 gallery images, Today Special, hidden and courier flags
- **Categories:** add, rename (updates products), delete
- **Media:** multi-upload and drag and drop, add by link, search, name and alt text,
  copy address, delete (blocked while in use), image picker
- **Orders:** search and status filter, detail popup, status change, courier and tracking number
- **Courier:** manage companies and tracking link templates, list of parcels waiting to ship
- **Customers:** grouped by phone number. **Reports:** sales by product, orders by status
- **Users:** Super Admin, Admin, Manager. **Profile:** name, email, password
- **Settings:** store name, domain, description, WhatsApp number, phone, logo, home headline,
  services, text pages
- Light and dark theme, responsive layout

## 8. Data model

Tables:

- `products(slug, position, data JSON, id)`; `id` is permanent, `slug` is the link name
- `order_events(id, order_id, created_at, actor_id, actor_name, from_status, to_status)`
- `schema_migrations(id, name, applied_at)`; upgrades are in `lib/migrations.ts`, tests in `tests/`
  (`npm test`, Node 22.18 or newer). Browser pages receive only `ProductCard` fields
- `settings(key, value JSON)` holding store settings, text pages and couriers
- `orders(id, created_at, name, email, phone, items JSON, total, status, address, courier, tracking)`
- `users(id, name, email, role, password, active, version, created_at)`
- `media(id, src, source, name, alt, bytes, created_at)`

Main types (`lib/types.ts`):

- **Product:** slug, name, categories[], price, oldPrice, image?, gallery?[], color, special?,
  hidden?, physical?, landing?
- **Order status:** `new`, `paid`, `delivered`, `cancelled`. Revenue counts only paid and delivered
- **Roles:** `SUPER_ADMIN`, `ADMIN`, `MANAGER`. Managers cannot delete, or open Users and Settings.
  Only a Super Admin can manage Super Admins

## 9. Security as built

- Owner login with `ADMIN_PASSWORD` (email left empty); team users with email and password
- Passwords hashed with scrypt; signed, HTTP-only session cookie lasting 7 days
- Every admin page and action checks the role on the server
- Order prices and names are read from the database, never from the browser
- Uploads: JPG, PNG, WebP, GIF only, checked by file content, up to 4 MB
- Login and order rate limits are in memory, per server instance

## 10. Environment variables

`ADMIN_PASSWORD`, `SESSION_SECRET`, `DATABASE_URL`, `DATABASE_AUTH_TOKEN`,
`NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`

Values live only in `.env.local` (ignored by Git) and in the host's settings.

## 11. Testing so far and known limits

Checked by hand in a browser at desktop and phone sizes, plus production builds.

Not tested: Cloudinary upload, Turso connection, Vercel deployment, a real WhatsApp order
from start to finish. There are no automated tests.

Limits: orders, customers and reports are filtered in memory (fine for a small shop only);
local database and uploads do not persist on serverless hosting; local data does not sync
between my office and home computers.

## 12. Not built yet

- Payment gateway (bKash, Nagad, PayStation or similar)
- Automatic delivery of digital files after payment
- Customer accounts and order history
- Courier API booking, delivery charges, delivery zones
- Coupons, reviews, homepage section editor, email or SMS notifications
- Stock, variants, SEO extras (sitemap, social images), analytics or ad tracking pixels

Still placeholder: store name "YourStore", domain, 12 sample products, policy pages.

## 13. My goal now

> Write what you want here.

## Rules for any AI assistant

- The repository is public: never commit passwords, keys, databases or customer data
- Keep the existing stack, structure and visual style
- Build and check changes before saying they work
- Ask before committing or pushing
