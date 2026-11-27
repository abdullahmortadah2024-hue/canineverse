# Canineverse — Modular Monolith Production Architecture

منصة **Canineverse** المبنية بـ `Next.js 15 (App Router)` + `TypeScript` + `Tailwind CSS v4` + `Drizzle ORM` + `SQLite/LibSQL` (جاهزة للترحيل إلى PostgreSQL) + `Auth (JWT/bcryptjs + RBAC)` + `Vitest`.

## الأوامر الأساسية

```bash
npm install
npm run db:push
npm run db:seed
npm test
npm run typecheck
npm run build
npm run dev
```

## حسابات المعاينة التجريبية (Seeded Demo Accounts)
- **حساب المالك:** `demo@canineverse.app` / `Canine123!`
- **حساب الإدارة (`/admin`):** `admin@canineverse.app` / `Canine123!`
- **حساب الطبيب البيطري:** `vet@canineverse.app` / `Canine123!`

## المجلدات المعمارية (`src/`)
- `src/db/`: مخطط الجداول (`schema.ts`) والاتصال (`index.ts`) وبذور البيانات (`seed.ts`).
- `src/modules/auth/`: الجلسات الموقّعة (`session.ts`)، الصلاحيات RBAC (`rbac.ts`)، وروابط الطبيب البيطري الموقّتة.
- `src/modules/clinical/`: الحاسبات السريرية المعتمدة على **Merck Veterinary Manual** و**AAHA 2024** و**WSAVA**.
- `src/modules/breeds/`: قاعدة السلالات المصنّفة ومستشار الاختيار الذكي.
- `src/modules/ai-engine/`: المساعد الذكي (`AI Dog Companion`) بضوابط السلامة البيطرية.
- `src/app/api/`: نقاط النهاية الفعلية (Auth, Pets, Records, Clinical, AI, Bookings, Orders, Adoption, Community, Admin, QR).
- `src/app/card/[token]/`: بطاقة الهوية الرقمية القابلة للمشاركة و`Pawprint QR` للمفقودات.
- `src/app/admin/`: لوحة تحكم الإدارة والرقابة (RBAC).
