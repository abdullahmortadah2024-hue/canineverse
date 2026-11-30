import Link from "next/link";
import { WifiOff, ArrowRight } from "lucide-react";

export default function OfflinePage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-stone-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100">
      <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200 dark:border-slate-800 text-center space-y-4">
        <WifiOff className="w-10 h-10 text-amber-500 mx-auto" />
        <h1 className="text-xl font-black">أنت تتصفح دون اتصال / Offline Mode</h1>
        <p className="text-xs text-slate-500 leading-relaxed">
          تم تحميل الغلاف المحفوظ من ذاكرة التطبيق (PWA Service Worker). تتطلب السجلات الحيّة والتزامن السحابي إعادة الاتصال بالإنترنت.
        </p>
        <Link href="/" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 text-white text-xs font-bold">
          <ArrowRight className="w-4 h-4" />
          <span>إعادة المحاولة · Retry Home</span>
        </Link>
      </div>
    </div>
  );
}
