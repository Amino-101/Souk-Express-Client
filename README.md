# Souk Express: marketplace builder (web app)

Souk Express lets a business owner build and run their own online marketplace without code. You set up the marketplace (name, language, currency, opening hours, branding, listing fields and categories), then manage listings from one back office.

This repo is the React front end. The API lives in [souk-express-server](https://github.com/Amino-101/Souk-Express-Server).

![React](https://img.shields.io/badge/React_19-20232A?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?logo=tailwindcss&logoColor=white)
![TanStack Query](https://img.shields.io/badge/TanStack_Query-FF4154?logo=reactquery&logoColor=white)

## Features

**Build your marketplace**
- General settings: marketplace name, language (Arabic, English, French), currency, working days and hours, online or physical location with a Google Maps preview
- Listing blueprint: choose which standard fields show, add custom fields (text, number, options, units) per product or per variant
- Categories and filters
- Content and design: navbar, footer, marketplace texts, email texts, branding
- Monetization and promo codes, payments, analytics and Search Console integration screens

**Manage your marketplace**
- Listings with bulk actions (availability, visibility, categories, delete)
- Image upload straight to S3 through presigned URLs
- Dashboard, orders, reviews, billing and social media campaign screens

**Under the hood**
- JWT auth with access and refresh tokens, protected and public routes
- Server state with TanStack Query, one typed service class per API domain
- Context providers for auth and marketplace settings

## Getting started

Start the [API](https://github.com/Amino-101/Souk-Express-Server) on port 3000 first, then:

```bash
npm install
npm run dev        # http://localhost:5173
```

Optional: create `.env.local` with `VITE_GOOGLE_MAPS_EMBED_KEY=...` to show the map preview in General settings.

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Type check and production build into `dist/` |
| `npm run preview` | Serve the production build |
| `npm run lint` | ESLint |

## Project structure

| Path | What |
|---|---|
| `src/pages/build/` | Marketplace setup: settings, listings config, content, design, integrations, members, monetization |
| `src/pages/manage/` | Day to day operations: dashboard, listings, orders, reviews, billing |
| `src/services/` | API clients (auth, listings, blueprint, categories, general settings) |
| `src/hooks/` | TanStack Query hooks on top of the services |
| `src/context/` | Auth and marketplace settings providers |
| `src/models/` | TypeScript types matching the API |
| `src/layouts/`, `src/routes/` | App shell, sidebar, navbar, route guards |

## Status

Personal project, work in progress. Auth, general settings, categories, the listing blueprint and listings are wired to the real API. The dashboard, orders, reviews, billing, content, design, monetization and integration screens are UI only for now.
