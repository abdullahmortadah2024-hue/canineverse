import Link from "next/link";
import { cookies } from "next/headers";
import { ArrowRight, Dog, ShieldCheck } from "lucide-react";
import { bi, type AppLang } from "@/modules/i18n/localization";

export async function LegalPageShell({
  titleAr,
  titleEn,
  subtitleAr,
  subtitleEn,
  children
}: {
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  children: (lang: AppLang) => React.ReactNode;
}) {
  const cookieStore = await cookies();
  const lang: AppLang = cookieStore.get("canineverse_lang")?.value === "en" ? "en" : "ar";

  return (
    <div dir={lang === "ar" ? "rtl" : "ltr"} className="min-h-screen bg-stone-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col">
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 font-black text-base">
            <span className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center">
              <Dog className="w-4 h-4" />
            </span>
            <span>Canineverse</span>
          </Link>
          <div className="flex items-center gap-3 text-xs font-bold">
            <Link href="/privacy" className="hover:text-amber-600">{bi(lang, "الخصوصية", "Privacy")}</Link>
            <Link href="/terms" className="hover:text-amber-600">{bi(lang, "الشروط", "Terms")}</Link>
            <Link href="/refund-policy" className="hover:text-amber-600">{bi(lang, "الاسترداد", "Refunds")}</Link>
            <Link href="/contact" className="hover:text-amber-600">{bi(lang, "تواصل معنا", "Contact")}</Link>
            <Link href="/" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-amber-500 text-white">
              <ArrowRight className={`w-3.5 h-3.5 ${lang === "en" ? "rotate-180" : ""}`} />
              <span>{bi(lang, "الرئيسية", "Home")}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{bi(lang, "آخر تحديث للسياسة: 2026-11-30", "Last Updated: 2026-11-30")}</span>
          </div>
          <h1 className="text-2xl font-black">{bi(lang, titleAr, titleEn)}</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">{bi(lang, subtitleAr, subtitleEn)}</p>
        </div>

        <div className="space-y-4 text-xs sm:text-sm leading-relaxed">{children(lang)}</div>
      </main>
    </div>
  );
}
