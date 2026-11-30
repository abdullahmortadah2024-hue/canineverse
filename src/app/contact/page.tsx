import type { Metadata } from "next";
import { LegalPageShell } from "@/components/LegalPageShell";
import { ContactFormClient } from "@/components/ContactFormClient";
import { bi } from "@/modules/i18n/localization";
import { getPublicSiteUrl } from "@/modules/seo/siteUrl";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "تواصل معنا وطلبات الخصوصية | Contact & Support — Canineverse",
  description:
    "نموذج الدعم المباشر المراقَب لاستفسارات الخصوصية، طلبات الحذف والتصدير، ومراجعات المحتوى البيطري في Canineverse.",
  alternates: { canonical: `${getPublicSiteUrl()}/contact` }
};

export default async function ContactPage() {
  return (
    <LegalPageShell
      titleAr="التواصل والدعم وطلبات الخصوصية"
      titleEn="Contact, Support & Privacy Desk"
      subtitleAr="القناة الرسمية المراقَبة لاستقبال طلبات الخصوصية وحذف البيانات ومراجعة المعايير البيطرية مباشرة عبر المنصة."
      subtitleEn="Our monitored direct channel for privacy/deletion requests, clinical guidance review, and platform support."
    >
      {(lang) => (
        <div className="space-y-4">
          <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <strong className="block font-black">{bi(lang, "قناة الدعم وحماية البيانات الرسمية:", "Monitored Privacy & Support Channel:")}</strong>
              <span className="text-slate-600 dark:text-slate-300">
                {bi(
                  lang,
                  "نموذج التواصل المباشر أدناه (يُحفظ مباشرة في قاعدة البيانات ولوحة المراجعة الإدارية دون بريد خارجي غير مفعّل).",
                  "Direct Support Desk form below (persisted directly in database and monitored in the Admin Console — zero unmonitored placeholder emails)."
                )}
              </span>
            </div>
            <div>
              <strong className="block font-black">{bi(lang, "زمن الاستجابة لطلبات الحذف والتصدير:", "Privacy Request SLA:")}</strong>
              <span className="text-slate-600 dark:text-slate-300">{bi(lang, "تصدير وحذف ذاتي فوري من الحساب (GET/DELETE /api/account/data)، أو معالجة خلال 72 ساعة عبر النموذج.", "Instant self-serve export/delete (GET/DELETE /api/account/data), or < 72h review via this desk.")}</span>
            </div>
          </div>
          <ContactFormClient lang={lang} />
        </div>
      )}
    </LegalPageShell>
  );
}
