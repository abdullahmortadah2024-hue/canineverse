import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/LegalPageShell";
import { bi } from "@/modules/i18n/localization";
import { getPublicSiteUrl } from "@/modules/seo/siteUrl";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "شروط الاستخدام والتنبيه الطبي | Terms of Use — Canineverse",
  description:
    "شروط استخدام منصة Canineverse، وحدود الإرشاد البيطري والتغذية والسفر ومسؤولية مقدمي الخدمات.",
  alternates: { canonical: `${getPublicSiteUrl()}/terms` }
};

export default async function TermsPage() {
  return (
    <LegalPageShell
      titleAr="شروط الاستخدام والإخلاء الطبي"
      titleEn="Terms of Use & Clinical Disclaimer"
      subtitleAr="الضوابط التنظيمية لاستخدام المنصة وأدوات التثقيف البيطري وسوق الخدمات."
      subtitleEn="Terms governing platform access, non-diagnostic veterinary references, and service listings."
    >
      {(lang) => (
        <>
          <section className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
            <h2 className="text-base font-black">{bi(lang, "1. طبيعة الأدوات الطبية والطوارئ والماسح الذكي", "1. Educational Clinical & AI Boundaries")}</h2>
            <p className="text-slate-600 dark:text-slate-300">
              {bi(
                lang,
                "جميع الأدوات داخل Canineverse — بما في ذلك حاسبة سمية الشوكولاتة، مفكرة التطعيمات (AAHA)، فاحص الأعراض الطارئة، ومقترحات السلالات أو السلوك والبحث — هي أدوات تثقيفية وإرشادية فقط ولا تُعد تشخيصاً بيطرياً أو وصفة طبية بأي حال. في حالات الطوارئ أو صغر العمر أو الجفاف أو صعوبة التنفس يجب التوجه فوراً لطبيب بيطري مرخص.",
                "All clinical calculators, vaccination reminders, symptom triage guides, and AI breed/behavior tools are strictly educational and non-diagnostic. Never delay urgent veterinary consultation—especially for puppies, dehydration, breathing distress, or suspected toxin exposure."
              )}
            </p>
          </section>

          <section className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
            <h2 className="text-base font-black">{bi(lang, "2. التبني، معاينة السوق، والسلامة المجتمعية", "2. Ethical Adoption, Preview Listings & Voluntary Support")}</h2>
            <p className="text-slate-600 dark:text-slate-300">
              {bi(
                lang,
                "جميع ميزات المنصة مجانية 100% دون اشتراكات مدفوعة؛ وتُعرض قوائم العيادات والمتجر والملاجئ حالياً كمعاينة اختبارية (Sandbox Preview) دون تحصيل مالي أو التزام تعاقدي. ويُمنع الاتجار غير المشروع بالحيوانات أو نشر بلاغات مضللة، كما أن أي دعم طوعي بـ USDT (شبكة Polygon/POL) اختياري تماماً وغير قابل للاسترداد بعد تأكيده على السلسلة.",
                "All Canineverse tools are 100% free without paid paywalls, and market clinic/store/shelter cards currently serve as non-billing Sandbox Previews. Illegal animal sales and fraudulent posts are prohibited, and optional voluntary USDT (Polygon/POL) transfers are non-refundable once confirmed on-chain."
              )}
            </p>
          </section>

          <section className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
            <h2 className="text-base font-black">{bi(lang, "3. روابط ذات صلة", "3. Related Policies")}</h2>
            <div className="flex flex-wrap gap-3 pt-1 font-bold text-amber-600">
              <Link href="/privacy" className="underline">{bi(lang, "سياسة الخصوصية", "Privacy Policy")}</Link>
              <Link href="/refund-policy" className="underline">{bi(lang, "سياسة الاسترداد", "Refund Policy")}</Link>
              <Link href="/contact" className="underline">{bi(lang, "التواصل والدعم", "Contact Support")}</Link>
            </div>
          </section>
        </>
      )}
    </LegalPageShell>
  );
}
