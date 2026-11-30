# Project Profile

- **Project Name**: CanineVerse (`canineverse`)
- **Primary Stack**: TypeScript 5.7, Next.js 15.1.6 (App Router), React 19, Tailwind CSS 4, Drizzle ORM (`@libsql/client`, `pg`, `postgres`), Zod, Leaflet, Web Push (`web-push`), Vitest
- **Build Command**: `npm run build` (`next build`)
- **Dev Command**: `npm run dev` (`next dev`)
- **Test Command**: `npm test` (`vitest run`)
- **Typecheck & Lint**: `npm run typecheck` (`tsc --noEmit`), `npm run lint` (`next lint`)
- **Database Commands**: `npm run db:push`, `npm run db:seed`
- **Deployment Configs**: `netlify.toml` (Netlify), `vercel.json` (Vercel)
- **Constraints**:
  - Do not expose admin credentials, demo secrets, or `.env.local` values in client bundles or logs.
  - Clinical/veterinary guidance requires explicit review and source verification before release.
  - Bilingual RTL/LTR UI (Arabic + English) with dark mode and PWA support (`public/sw.js`).
