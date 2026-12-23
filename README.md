# Souk Express: online shop builder for Tunisian businesses (web app)

Souk Express gives any local shop in Tunisia an online store and a back office in a few minutes: an épicerie, a clothing boutique, a pharmacy, a cosmetics seller on Instagram. Customers order from a public storefront (cash on delivery by default) and the shop manages orders, stock, delivery fees per governorate and invoices from one dashboard.

The data lives in [Supabase](https://supabase.com) (Postgres, Auth, Storage). The schema and the small payment server are in [Souk-Express-Server](https://github.com/Amino-101/Souk-Express-Server).

![React](https://img.shields.io/badge/React_19-20232A?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?logo=supabase&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?logo=tailwindcss&logoColor=white)
![TanStack Query](https://img.shields.io/badge/TanStack_Query-FF4154?logo=reactquery&logoColor=white)

## Built for how shops sell in Tunisia

- **Prices in dinars with millimes** (`12,500 DT`), stored as `numeric(12,3)`
- **Cash on delivery** first, plus bank transfer (RIB) and card / e-DINAR / wallet payments through [Konnect](https://konnect.network)
- **Delivery fees per governorate**: all 24, each with its own fee, free-delivery threshold and delay
- **WhatsApp everywhere**: floating button on the store, "order on WhatsApp" on each product, one-click order confirmation messages from the back office
- **Phone numbers** checked and normalised to `+216 XX XXX XXX`
- **Orders from every channel**: website, WhatsApp, Facebook, Instagram, phone, in-store. Log them all in one place
- **Invoices** with matricule fiscal, TVA (0 / 7 / 13 / 19 %), timbre fiscal and yearly numbering (`FAC-2026-00001`), printable to PDF
- **French, Arabic (right-to-left) and English**, for the back office and the storefront

## Features

**Storefront** (`/s/<your-shop>`, public)
- Product grid with search and categories, product pages with photo gallery, discounts and stock hints
- Cart and one-page checkout: name, phone, governorate, address; promo codes; minimum order
- Order confirmation page, bank details for transfers, "pay now" for online payments

**Back office**
- Dashboard: revenue, orders, average basket, orders per day, top products and governorates, low stock, onboarding checklist
- Orders: status workflow (new → confirmed → preparing → shipped → delivered, or returned / cancelled), stock is put back on cancel or return, carrier and tracking number, internal notes, history, CSV export, manual orders
- Products: photos uploaded to Supabase Storage, stock, custom fields, bulk actions
- Categories, custom product fields, promo codes
- Settings: store identity and logo, contact and social links, delivery zones, payments and tax, opening hours

## Getting started

1. **Set up the database.** Follow the Supabase section in the [server README](https://github.com/Amino-101/Souk-Express-Server#readme). It takes about five minutes and is only the SQL migrations.
2. **Configure the app.**
   ```bash
   cp .env.example .env.local
   ```
   Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (or `VITE_SUPABASE_ANON_KEY`) from Supabase › Project Settings › API.
3. **Run it.**
   ```bash
   npm install
   npm run dev        # http://localhost:5173
   ```
4. Create an account on `/register`. Your shop, its 24 delivery zones and its blueprint are created automatically. Add products, then turn on **Published** in Settings › Store and share the link.

| Variable | Required | What |
|---|---|---|
| `VITE_SUPABASE_URL` | yes | Your project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | yes | Publishable or anon key (never the service role key) |
| `VITE_PAYMENT_API_URL` | for online payments | URL of the payment server |
| `VITE_GOOGLE_MAPS_EMBED_KEY` | no | Map preview in General settings |

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Type check and production build into `dist/` |
| `npm run preview` | Serve the production build |
| `npm run lint` | ESLint |

### Deploying

`npm run build` produces a static site in `dist/`. Any static host works (Vercel, Netlify, Cloudflare Pages). `vercel.json` and `public/_redirects` send every path to `index.html` so links such as `/s/my-shop/cart` work. Add your production URL to Supabase › Authentication › URL Configuration so sign-up and password-reset emails point to it.

## Project structure

| Path | What |
|---|---|
| `src/storefront/` | Public store: layout, catalogue, product, cart and checkout, order receipt |
| `src/pages/manage/` | Dashboard, orders, invoices, products |
| `src/pages/settings/` | Store, delivery zones, payments and tax |
| `src/pages/build/` | Categories, product fields, promo codes, general settings |
| `src/services/` | Supabase data access, one module per domain |
| `src/hooks/` | TanStack Query hooks on top of the services |
| `src/lib/` | Supabase client, money (TND), Tunisian governorates and phone helpers, errors |
| `src/i18n/` | French, Arabic and English dictionaries |
| `src/components/`, `src/layouts/`, `src/routes/` | UI kit, app shell, route guards |

Security is enforced in the database by row level security: a shop owner can only read and change their own rows, and the storefront can only see published shops. Order totals, stock and promo codes are computed in Postgres (`place_order`), never trusted from the browser.

## Status

Personal project. Tested end to end against a local Supabase (see the server README: `npm run test:smoke`). Not yet exercised with real Konnect sandbox keys or real outgoing auth emails.
