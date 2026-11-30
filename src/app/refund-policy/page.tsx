import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/LegalPageShell";
import { bi } from "@/modules/i18n/localization";
import { getPublicSiteUrl } from "@/modules/seo/siteUrl";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "سياسة الاسترداد والإلغاء | Refund Policy — Canineverse",
  description:
    "سياسة إلغاء الحجوزات، استرداد طلبات المتجر، الاشتراكات، وشفافية وضع التجربة المجاني free_sandbox_ledger.",
  alternates: { canonical: `${getPublicSiteUrl()}/refund-policy` }
};

export default async function RefundPolicyPage() {
  return (
    <LegalPageShell
      titleAr="سياسة الاسترداد والإلغاء"
      titleEn="Refund & Cancellation Policy"
      subtitleAr="الشفافية الكاملة بشأن المدفوعات التجريبية المجانية، حجوزات الخدمات، واشتراكات المزايا الإضافية."
      subtitleEn="Clear terms for free sandbox ledger previews, service booking cancellations, store returns, and subscription refunds."
    >
      {(lang) => (
        <>
          <section className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
            <h2 className="text-base font-black">{bi(lang, "1. وضع المعاينة المجاني (Free Sandbox Ledger)", "1. Free Sandbox Ledger Transparency")}</h2>
            <p className="text-slate-600 dark:text-slate-300">
              {bi(
                lang,
                "تعمل المنصة حالياً بوضع فحص مجاني بالكامل (free_sandbox_ledger) دون ربط بطاقات ائتمان أو تحصيل رسوم مالية فعلية. كما تظل أدوات السمّية والعيادة والطوارئ مجانية دائماً للجميع.",
                "The current deployment operates in free_sandbox_ledger mode with zero live card charges. Emergency, clinical toxicity, and triage tools always remain 100% free."
              )}
            </p>
          </section>

          <section className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
            <h2 className="text-base font-black">{bi(lang, "2. حجوزات الخدمات ومنتجات المتجر (عند تفعيل الدفع الحي)", "2. Bookings & Store Returns (When Live Checkout Is Active)")}</h2>
            <ul className="list-disc ps-5 space-y-1 text-slate-600 dark:text-slate-300">
              <li>{bi(lang, "إلغاء حجوزات التدريب والفندقة قبل الموعد بـ 24 ساعة فأكثر مؤهل لاسترداد كامل.", "Service bookings canceled 24+ hours prior to appointment qualify for full refund.")}</li>
              <li>{bi(lang, "المنتجات المادية غير المستخدمة وفي عبوتها الأصلية قابلة للإرجاع خلال 14 يوماً من الاستلام.", "Unused physical store items in original packaging may be returned within 14 days of delivery.")}</li>
              <li>{bi(lang, "يمكن إلغاء الاشتراك الشهري في أي وقت لإيقاف التجديد التلقائي، واسترداد أي خطأ في الفوترة خلال 7 أيام عبر الدعم.", "Subscriptions can be canceled anytime to stop renewal, with billing errors eligible for refund within 7 days.")}</li>
            </ul>
            <p className="pt-2">
              <Link href="/contact" className="text-amber-600 font-bold underline">
                {bi(lang, "تقديم طلب استرداد أو إلغاء عبر نموذج التواصل ←", "Submit a refund or cancellation inquiry →")}
              </Link>
            </p>
          </section>
        </>
      )}
    </LegalPageShell>
  );
}
