# Putting the store online

Hosting: **Vercel**. Database: **Turso**. Images: **Cloudinary**. Plan on about 30 minutes.
Each service changes its screens and prices now and then, so check their pricing pages before you start.

> Vercel's free "Hobby" plan is meant for non-commercial projects. A shop that takes orders
> needs a paid plan under their terms.

Never put the values below into a file you commit. This repository is public.

## 1. Database (Turso)

1. Sign up at https://turso.tech and create a database (pick the region closest to Bangladesh).
2. Copy the database URL (starts with `libsql://`).
3. Create an access token with read and write permission and copy it.

The tables and sample products are created automatically on the first visit.

## 2. Images (Cloudinary)

1. Sign up at https://cloudinary.com.
2. From the dashboard copy the **cloud name**, **API key** and **API secret**.

## 3. Hosting (Vercel)

1. Sign up at https://vercel.com with your GitHub account.
2. **Add New > Project**, then import `neotanvir/digitalsheba`.
3. Before deploying, add these under **Environment Variables**:

| Name | Value |
| --- | --- |
| `ADMIN_PASSWORD` | A new, long password. Do not reuse your local one. |
| `SESSION_SECRET` | A long random text (command below) |
| `DATABASE_URL` | Turso database URL |
| `DATABASE_AUTH_TOKEN` | Turso token |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |

Random text for `SESSION_SECRET`:

    node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

4. Press **Deploy**. If you change a variable later, redeploy for it to take effect.

## 4. Before you share the link

Open `https://your-address/admin` and log in (email empty, your new password).

- [ ] Settings: store name, domain, WhatsApp number, logo
- [ ] Products: delete or hide the sample products and add yours
- [ ] Settings > Pages: write the FAQs, privacy policy and about text
- [ ] Place a test order and check it arrives in WhatsApp and in Orders, then cancel it
- [ ] Courier: keep only the companies you use

## 5. Your own domain (optional)

In the Vercel project open **Settings > Domains**, add the domain, and set the DNS records
Vercel shows at your domain provider.

## Updating the site

Every `git push` to `main` deploys automatically.

## Using the same data at home

Put the same `DATABASE_URL`, `DATABASE_AUTH_TOKEN` and Cloudinary values in `.env.local`.
Your computer then reads and writes the **live** shop, so test orders and edits are real.
