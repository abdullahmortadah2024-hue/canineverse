# Canineverse — Global Free Canine Care, Breeds & Evidence Platform

منصة **Canineverse** مبنية بـ `Next.js 15 (App Router)` + `TypeScript` + `Tailwind CSS v4` + `Drizzle ORM` + `Supabase PostgreSQL` + `Auth (HttpOnly HMAC-SHA256 Signed Cookies + bcryptjs + RBAC)` + `Web Push (VAPID)` + `Vitest`.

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

## متغيرات البيئة (`.env.local`)
انسخ `.env.example` إلى `.env.local` واضبط القيم على بيئتك المحلية أو لوحة استضافة Netlify/Vercel. **لا ترفع `.env.local` إلى Git أو GitHub مطلقاً.**

## المجلدات المعمارية (`src/`)
- `src/db/`: مخطط الجداول (`schema.ts`)، الاتصال بـ PostgreSQL (`index.ts`)، وبذور البيانات المرجعية (`seed.ts`).
- `src/modules/auth/`: الجلسات الموقّعة (`session.ts`)، الصلاحيات RBAC (`rbac.ts`)، وروابط الطبيب البيطري الموقّتة.
- `src/modules/clinical/`: الحاسبات السريرية المعتمدة على **Merck Veterinary Manual** و**AAHA 2024** و**WSAVA**.
- `src/modules/breeds/`: قاعدة الـ 32 سلالة المعتمدة، التراخيص المرجعية لـ FCI/AKC، ومستشار الاختيار الذكي.
- `src/modules/ai-engine/`: المساعد الذكي (`AI Dog Companion`) بضوابط السلامة البيطرية ومؤشرات القياس.
- `src/modules/payments/`: وحدة التحقق الطوعي عبر شبكة Polygon (`USDT · POL`).
- `src/app/`: الصفحات المستقلة للأقسام (`/breeds`, `/clinic`, `/training`, `/viral`, `/passport`, `/market`, `/signature`) وصفحات السياسات (`/privacy`, `/terms`, `/refund-policy`, `/contact`) وبطاقات الهوية `/card/[token]`.
- `src/app/api/`: واجهات البرمجة الكاملة مع حماية المعدل (`rateLimit`) و`private, no-store` لمسارات البيانات الحساسة.
