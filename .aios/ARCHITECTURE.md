# Architecture

## System Overview
CanineVerse is a bilingual (Arabic RTL / English LTR) full-stack Next.js 15 App Router web application and PWA for dog care, breeds, training, clinical tools, digital ID/cards, and community features, backed by Drizzle ORM (`@libsql/client` / Postgres) and deployable to Netlify/Vercel.

## Module Boundaries
- `src/app/` — App Router pages, layouts, metadata/PWA routes (`manifest.ts`, `robots.ts`, `sitemap.ts`), API handlers (`api/`), legal/privacy/admin/card routes (`admin/`, `card/`, `contact/`, `offline/`, `privacy/`, `refund-policy/`, `terms/`).
- `src/components/` — Reusable UI and interactive feature components (RTL/LTR + dark mode).
- `src/db/` — Drizzle schema (`schema.ts`), DB connection (`index.ts`), and seed script (`seed.ts`).
- `src/modules/` — Domain logic separated by concern:
  - `ai-engine/` — AI features and prompts
  - `auth/` — Authentication, RBAC, session handling
  - `breeds/` — Dog breed data and lookups
  - `clinical/` — Veterinary/clinical utilities
  - `i18n/` — Arabic/English localization
  - `intelligence/` — Analytics and smart insights
  - `recommendations/` — Personalized suggestions
  - `security/` — Security headers, validation, guards
  - `seo/` — SEO helpers and metadata
  - `storage/` — Persistence/media helpers
  - `trust/` — Trust/verification badges
- `public/` — Static assets and service worker (`sw.js`).
