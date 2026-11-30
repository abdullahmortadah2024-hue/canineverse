# Current Focus

## Active Goal
Address security, clinical content accuracy, SEO/PWA metadata, and privacy compliance findings from the latest audit on `canineverse.netlify.app` (including `manifest.ts`, `robots.ts`, `sitemap.ts`, `public/sw.js`, `layout.tsx`, and `card/[token]/page.tsx`).

## Open Blockers / Priorities
- Ensure demo admin credentials are never shipped in client-side code or exposed in production (`admin` route hardening).
- Verify veterinary/clinical claims against authoritative sources (e.g., AAHA 2024 vaccine guidance) before user-facing display.
- Run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` after fixes before redeploying.
