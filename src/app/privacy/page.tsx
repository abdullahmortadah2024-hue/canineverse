import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/LegalPageShell";
import { bi } from "@/modules/i18n/localization";
import { getPublicSiteUrl } from "@/modules/seo/siteUrl";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "سياسة الخصوصية وحقوق البيانات | Privacy Policy — Canineverse",
  description:
    "كيف يحمي Canineverse بيانات الكلاب الصحية، التطعيمات، الصور، أرقام الهواتف، تنبيهات الفقدان، الموافقة البحثية، وكيفية تصدير البيانات أو حذفها.",
  alternates: { canonical: `${getPublicSiteUrl()}/privacy` }
};

export default async function PrivacyPolicyPage() {
  return (
    <LegalPageShell
      titleAr="سياسة الخصوصية وحقوق البيانات"
      titleEn="Privacy Policy & Data Protection"
      subtitleAr="نوضح بشفافية البيانات التي نجمعها لحسابات الملاك وسجلات الكلاب الطبية والمفقودة والموافقات البحثية وكيفية التحكم فيها."
      subtitleEn="Transparent explanation of what pet health, location, photo, phone, booking, and research data we collect and how to export, revoke, or delete it."
    >
      {(lang) => (
        <>
          <section className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
            <h2 className="text-base font-black">{bi(lang, "1. نطاق البيانات التي نعالجها", "1. Categories of Data We Process")}</h2>
            <ul className="list-disc ps-5 space-y-1 text-slate-600 dark:text-slate-300">
              <li>{bi(lang, "بيانات الحساب: الاسم، البريد الإلكتروني، الدولة المفضلة، اللغة، وسجل الجلسات المشفرة (HttpOnly HMAC).", "Account Data: Name, email address, preferred country, language, and encrypted HttpOnly session state.")}</li>
              <li>{bi(lang, "السجلات الصحية للكلب: الأوزان، التطعيمات، الأدوية، الحساسية الغذائية، الزيارات البيطرية، وسجلات التجارب الغذائية/السلوكية.", "Canine Health Records: Weight logs, vaccination dates, medications, food allergies, vet visits, and experiment observations.")}</li>
              <li>{bi(lang, "الصور وملفات الكلاب: صور بطاقة الهوية الرقمية وتحليل الماسح؛ تُفحص البايتات السحرية للملف ولا تُشارك علناً إلا ضمن نطاق البطاقة التي تنشرها.", "Photos & Media: Uploaded identity card photos and scanner captures (validated by magic bytes) kept strictly within your permitted card scope.")}</li>
              <li>{bi(lang, "الهواتف ومعلومات الفقدان والموقع: أرقام هواتف العيادات أو مقدمي التبني وتقارير موقع الكلاب المفقودة؛ عند تفعيل وضع الكلب المفقود يتم إخفاء بيانات الاتصال الحساسة في البطاقة العامة لحماية المالك.", "Phone Numbers, Lost-Pet Alerts & Location: Reference clinic phones, adoption inquiry numbers, and general lost-pet coordinates. When Lost Mode is active, direct owner contact is masked on the public QR card.")}</li>
              <li>{bi(lang, "الحجوزات والمدفوعات والاشتراكات: فواتير الطلبات وحجوزات الخدمات؛ في وضع المعاينة المجاني (free_sandbox_ledger) لا تتم أي خصومات مالية حقيقية.", "Bookings, Orders & Billing: Service bookings, store orders, and ledger invoices (no real credit card charges occur in free_sandbox_ledger mode).")}</li>
            </ul>
          </section>

          <section className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
            <h2 className="text-base font-black">{bi(lang, "2. الاحتفاظ بالبيانات وحذفها وتصديرها", "2. Data Retention, Export & Permanent Deletion")}</h2>
            <p className="text-slate-600 dark:text-slate-300">
              {bi(
                lang,
                "نحتفظ ببيانات حسابك وملفات كلابك طوال مدة نشاط الحساب لتشغيل السجل الطبي وبطاقة QR. يمكنك في أي وقت تنزيل نسخة JSON شاملة لكل بياناتك أو حذف حسابك وكل سجلاته نهائياً.",
                "We retain your account and canine records while your account remains active. At any time you may export a full JSON copy of all personal and pet records or permanently delete your account and cascading data."
              )}
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <a href="/api/account/data" className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-amber-500 text-white text-xs font-bold">
                {bi(lang, "تنزيل نسخة بياناتي (JSON — يتطلب تسجيل الدخول)", "Export My Data (JSON — Sign-in Required)")}
              </a>
              <Link href="/contact" className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold">
                {bi(lang, "طلب مساعدة لحذف الحساب / الخصوصية", "Request Privacy / Deletion Support")}
              </Link>
            </div>
          </section>

          <section className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
            <h2 className="text-base font-black">{bi(lang, "3. الموافقة البحثية وآلية سحبها (Cross-Dog Opt-In)", "3. Exploratory Research Consent & Withdrawal")}</h2>
            <p className="text-slate-600 dark:text-slate-300">
              {bi(
                lang,
                "المساهمة في شبكة الأبحاث الاستكشافية اختيارية بالكامل (Opt-In) ومجهولة الهوية تماماً بدون أسماء أو هواتف أو استخدام إعلاني تجاري. كما نطبق حداً أدنى صارماً لحجم العينة (n >= 5) لإخفاء أي إحصاءات قد تكشف حالات فردية. يمكنك سحب موافقتك فوراً في أي لحظة من تبويب خط الأساس (Baseline) داخل التوأم الرقمي (PATCH /api/intelligence/evidence) ليتم استبعاد كل نتائج كلبك المستقبلية والحالية من الحسابات المجمّعة.",
                "Participation in exploratory Cross-Dog research is strictly opt-in, anonymized without personal identifiers, and shielded by a k-anonymity minimum threshold (n >= 5). You can immediately revoke consent from the Baseline tab inside the Digital Twin Lab (PATCH /api/intelligence/evidence), excluding your dog's records from cohort aggregation."
              )}
            </p>
          </section>
        </>
      )}
    </LegalPageShell>
  );
}
