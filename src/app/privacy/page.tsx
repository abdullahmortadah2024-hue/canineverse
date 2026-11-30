import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/LegalPageShell";
import { bi } from "@/modules/i18n/localization";
import { getPublicSiteUrl } from "@/modules/seo/siteUrl";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "سياسة الخصوصية وحقوق البيانات | Privacy Policy — Canineverse",
  description:
    "كيف يحمي Canineverse بيانات الكلاب الصحية، التطعيمات، الصور، أرقام الهواتف، تنبيهات الفقدان، الموافقة البحثية، وآلية التصدير والحذف الفعلي.",
  alternates: { canonical: `${getPublicSiteUrl()}/privacy` }
};

export default async function PrivacyPolicyPage() {
  return (
    <LegalPageShell
      titleAr="سياسة الخصوصية وحقوق البيانات"
      titleEn="Privacy Policy & Data Protection"
      subtitleAr="نوضح بشفافية البيانات التي نعالجها لحسابات الملاك وسجلات الكلاب الطبية والمفقودة والموافقات البحثية وكيفية تصديرها أو حذفها نهائياً."
      subtitleEn="Transparent explanation of pet health, location, photo, phone, preview booking, and research data processing, export, and deletion."
    >
      {(lang) => (
        <>
          <section className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
            <h2 className="text-base font-black">{bi(lang, "1. نطاق البيانات التي نعالجها", "1. Categories of Data We Process")}</h2>
            <ul className="list-disc ps-5 space-y-1.5 text-slate-600 dark:text-slate-300">
              <li>
                {bi(
                  lang,
                  "بيانات الحساب والجلسة: الاسم، البريد الإلكتروني، الدولة المفضلة، اللغة، وكلمة مرور مجزأة بـ bcrypt؛ وتُدار الجلسة بملف تعريف ارتباط (HttpOnly Cookie) موقّع رقمياً بخوارزمية HMAC-SHA256 لضمان السلامة ومنع التلاعب (وهي آلية توقيع وتحقق وليست تشفيراً لنص الجلسة).",
                  "Account & Session Data: Name, email, country/language preferences, and bcrypt password hashes. Sessions rely on signed HttpOnly cookies verified via HMAC-SHA256 integrity checks (HMAC provides tamper-resistance rather than symmetric encryption)."
                )}
              </li>
              <li>
                {bi(
                  lang,
                  "السجلات الصحية للكلب: الأوزان، تواريخ التطعيمات، الأدوية، الحساسية الغذائية، الزيارات البيطرية، وسجلات التجارب الغذائية/السلوكية.",
                  "Canine Health Records: Weight logs, vaccination dates, medications, food allergies, vet visits, and experiment observations."
                )}
              </li>
              <li>
                {bi(
                  lang,
                  "الصور والوسائط: صور بطاقة الهوية الرقمية وتحليل الماسح؛ تُفحص البايتات السحرية (Magic Bytes) للتحقق من الصيغة ولا تُشارك علناً إلا ضمن نطاق البطاقة التي تختار نشرها.",
                  "Photos & Media: Uploaded identity card photos and scanner inputs (validated by file magic bytes) shared publicly only inside your active card."
                )}
              </li>
              <li>
                {bi(
                  lang,
                  "الهواتف ومعلومات الفقدان والموقع: أرقام هواتف العيادات أو مقدمي طلبات التبني وتقارير موقع الكلاب المفقودة؛ عند تفعيل وضع الكلب المفقود يتم إخفاء بيانات الاتصال الحساسة في البطاقة العامة لحماية المالك.",
                  "Phone Numbers, Lost-Pet Alerts & Location: Reference clinic phones, adoption applicant phone numbers, and approximate lost-dog zones. When Lost Mode is active, sensitive contact details are masked on public QR cards."
                )}
              </li>
              <li>
                {bi(
                  lang,
                  "معاينات السوق والدعم الطوعي: المنصة مجانية 100%؛ قوائم السوق بيانات معاينة لا تحصّل أموالاً، وإذا أرسلت دعماً طوعياً عبر USDT (Polygon/POL) وسجّلت معرف المعاملة اختيارياً فنحتفظ بـ txHash فقط لأغراض المطابقة العامة دون جمع أي مفاتيح خاصة أو بطاقات بنكية.",
                  "Preview Marketplace & Voluntary Support: Canineverse is 100% free with non-billing sandbox listings. If you optionally log a voluntary USDT (Polygon/POL) transaction hash, only the public txHash is stored for reconciliation; no private keys or bank cards are ever collected."
                )}
              </li>
            </ul>
          </section>

          <section className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
            <h2 className="text-base font-black">{bi(lang, "2. الاحتفاظ بالبيانات وآلية التصدير والحذف النهائي", "2. Data Retention, JSON Export & Permanent Deletion")}</h2>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              {bi(
                lang,
                "نحتفظ ببيانات حسابك وملفات كلابك طوال مدة نشاط الحساب لتشغيل السجل الطبي وبطاقة QR. يمكنك في أي لحظة بعد تسجيل الدخول: (أ) تنزيل نسخة JSON شاملة لكل بياناتك مباشرة عبر المسار GET /api/account/data أو من الزر أدناه، أو (ب) تنفيذ الحذف الذاتي النهائي الفوري لحسابك وكل جداوله عبر الطلب DELETE /api/account/data بتمرير عبارة التأكيد \"DELETE\" من الحساب، أو تقديم طلب مساعدة عبر نموذج /contact.",
                "We retain your account and canine records while your account remains active. While signed in you may: (a) immediately export a full JSON archive via GET /api/account/data or the button below, or (b) permanently cascade-delete your account via DELETE /api/account/data with confirmPhrase \"DELETE\", or submit an assistance request at /contact."
              )}
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <a href="/api/account/data" className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-amber-500 text-white text-xs font-bold">
                {bi(lang, "تنزيل نسخة بياناتي (JSON — يتطلب تسجيل الدخول)", "Export My Data (JSON — Sign-in Required)")}
              </a>
              <Link href="/contact" className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold">
                {bi(lang, "تقديم طلب دعم أو حذف عبر /contact", "Submit Privacy / Deletion Request at /contact")}
              </Link>
            </div>
          </section>

          <section className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
            <h2 className="text-base font-black">{bi(lang, "3. الموافقة البحثية وآلية سحبها (Cross-Dog Opt-In)", "3. Exploratory Cohort Research & Consent Withdrawal")}</h2>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              {bi(
                lang,
                "المساهمة في شبكة الأبحاث الاستكشافية اختيارية بالكامل (Opt-In)، وتُعالج كبيانات مجمّعة ومنزوعة المعرّفات المباشرة (بدون أسماء أو هواتف أو استخدام تجاري). كما نطبق حداً أدنى صارماً لحجم العينة (k >= 5) لإخفاء المجموعات الصغيرة والحد من مخاطر الاستدلال الفردي. يمكنك سحب موافقتك فوراً في أي لحظة من تبويب خط الأساس (Baseline) داخل التوأم الرقمي (PATCH /api/intelligence/evidence) ليُستبعد كلبك من الإحصاءات المجمّعة.",
                "Participation in exploratory Cross-Dog cohort summaries is strictly opt-in, aggregated without direct personal identifiers, and shielded by a strict minimum cohort threshold (k >= 5) to suppress small-group inference risks. You can revoke consent immediately anytime from the Baseline tab inside the Digital Twin Lab (PATCH /api/intelligence/evidence)."
              )}
            </p>
          </section>
        </>
      )}
    </LegalPageShell>
  );
}
