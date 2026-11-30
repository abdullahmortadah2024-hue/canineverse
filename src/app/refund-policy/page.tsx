import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/LegalPageShell";
import { bi } from "@/modules/i18n/localization";
import { USDT_POLYGON_DEPOSIT_ADDRESS } from "@/modules/payments/usdtPolygon";
import { getPublicSiteUrl } from "@/modules/seo/siteUrl";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "سياسة الاسترداد والدعم المجاني | Free Access & Refund Policy — Canineverse",
  description:
    "شفافية النموذج المجاني 100% في Canineverse، وتمييز قوائم معاينة السوق، وسياسة الدعم الطوعي عبر USDT (Polygon / POL).",
  alternates: { canonical: `${getPublicSiteUrl()}/refund-policy` }
};

export default async function RefundPolicyPage() {
  return (
    <LegalPageShell
      titleAr="سياسة الاسترداد، المجانية، والدعم الطوعي"
      titleEn="100% Free Model, Preview Policy & Voluntary Support"
      subtitleAr="المنصة مجانية 100% دون اشتراكات مدفوعة أو تحصيل تجاري في قوائم المعاينة، مع توضيح ضوابط الدعم الطوعي عبر البلوكشين."
      subtitleEn="Canineverse is 100% free with non-billing marketplace previews; voluntary on-chain USDT (Polygon/POL) terms explained clearly."
    >
      {(lang) => (
        <>
          <section className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
            <h2 className="text-base font-black">{bi(lang, "1. مجانية المنصة ومعاينة السوق (Sandbox Preview)", "1. 100% Free Access & Sample Marketplace Previews")}</h2>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              {bi(
                lang,
                "تعمل منصة Canineverse بنموذج مجاني بالكامل (100% Free Access — $0) دون باقات مدفوعة أو بوابات بطاقات ائتمان. كما أن قوائم العيادات والملاجئ والمنتجات داخل السوق حالياً هي بيانات معاينة اختبارية (Sample Preview) لا يترتب عليها أي التزام مالي أو تحصيل.",
                "Canineverse operates as a 100% Free platform ($0) without paid subscription tiers or credit card billing. Clinic, store, and shelter entries in the marketplace are currently illustrative Sandbox Previews with zero financial charges."
              )}
            </p>
          </section>

          <section className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
            <h2 className="text-base font-black">{bi(lang, "2. سياسة الدعم المجتمعي الطوعي (USDT · Polygon / POL)", "2. Voluntary Community Support (USDT · Polygon / POL)")}</h2>
            <ul className="list-disc ps-5 space-y-1.5 text-slate-600 dark:text-slate-300">
              <li>
                {bi(
                  lang,
                  `أي تحويل إلى عنوان الدعم المعلن (${USDT_POLYGON_DEPOSIT_ADDRESS} على شبكة Polygon POS / POL بعملة USDT) هو مساهمة طوعية بالكامل لدعم تشغيل المنصة المجانية ولا يُعد رسماً للحصول على أي ميزة.`,
                  `Any transfer to the published support wallet (${USDT_POLYGON_DEPOSIT_ADDRESS} on Polygon POS / POL in USDT) is strictly voluntary and not required for any feature.`
                )}
              </li>
              <li>
                {bi(
                  lang,
                  "نظراً لطبيعة معاملات البلوكشين غير القابلة للعكس على شبكة Polygon (POL)، فإن التحويلات الطوعية المؤكدة على السلسلة نهائية وغير قابلة للاسترداد التلقائي.",
                  "Due to the irreversible nature of blockchain transfers on Polygon POS (POL), confirmed voluntary support transactions are final and non-refundable."
                )}
              </li>
              <li>
                {bi(
                  lang,
                  "تأكد دائماً من اختيار شبكة Polygon (POL) عند الإرسال لتجنب فقدان الأصول على شبكات غير متوافقة.",
                  "Always verify that you select the Polygon (POL) network before broadcasting a transfer."
                )}
              </li>
            </ul>
            <p className="pt-2">
              <Link href="/contact" className="text-amber-600 font-bold underline">
                {bi(lang, "التواصل مع فريق الدعم عبر النموذج المباشر (/contact) ←", "Reach Support Desk at /contact →")}
              </Link>
            </p>
          </section>
        </>
      )}
    </LegalPageShell>
  );
}
