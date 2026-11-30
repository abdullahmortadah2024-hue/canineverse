"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck, Users, Dog, CalendarCheck, ShoppingBag, ArrowRight, Check, X, TrendingUp, Cpu, Flag, Award, Languages, Download, FlaskConical } from "lucide-react";
import { bi, type AppLang } from "@/modules/i18n/localization";
import { BADGE_LABELS, type TrustBadgeType } from "@/modules/trust/badges";

interface OverviewData {
  metrics: { users: number; pets: number; bookings: number; orders: number; adoptionApplications: number };
  growthAnalytics: {
    paidConversionPct: number;
    paidUsers: number;
    d7RetentionProxyPct: number;
    aiCallsTotal: number;
    aiAbstainedCount: number;
    aiTotalCostUsd: number;
    avgLatencyMs: number;
    openModerationCount: number;
  };
  intelligenceStats?: {
    evidenceTotal: number;
    observedCount: number;
    inferredCount: number;
    validatedCount: number;
    experimentsTotal: number;
    validatedOutcomesCount: number;
    confoundedOutcomesCount: number;
    consentingResearchPetsCount: number;
  };
  providers: Array<{ id: string; nameAr: string; roleAr: string; cityAr: string; verificationStatus: string; licenseRef: string | null }>;
  trustBadges: Array<{ id: string; entityId: string; entityName: string; badgeType: string; certificateRef: string; issuerAuthority: string; expiresAt: string; status: string }>;
  moderationReports: Array<{ id: string; targetType: string; targetId: string; reason: string; details: string; status: string; createdAt: string }>;
  aiEvalLogs: Array<{ id: string; feature: string; modelVersion: string; confidencePct: number; abstained: boolean; latencyMs: number; estimatedCostUsd: number; createdAt: string }>;
  recentOrders: Array<{ id: string; orderCode: string; customerName: string; total: number; status: string; createdAt: string }>;
  auditLogs: Array<{ id: string; actorRole: string; action: string; targetType: string; targetId: string; createdAt: string }>;
}

export default function AdminDashboardPage() {
  const [lang, setLang] = useState<AppLang>("ar");
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginBusy, setLoginBusy] = useState(false);

  // Issue Trust Certificate form
  const [badgeEntityId, setBadgeEntityId] = useState("prov-2");
  const [badgeEntityName, setBadgeEntityName] = useState("Sara Home Boarding");
  const [badgeType, setBadgeType] = useState<"verified_vet" | "verified_provider" | "verified_shelter" | "verified_seller">("verified_provider");
  const [badgeRef, setBadgeRef] = useState("CERT-2026-9901");
  const [badgeIssuer, setBadgeIssuer] = useState("Canineverse Trust Council");
  const [badgeExpiry, setBadgeExpiry] = useState("2027-06-01");
  const [adminMsg, setAdminMsg] = useState<string | null>(null);
  const [benchmarkLoading, setBenchmarkLoading] = useState(false);
  const [benchmarkResult, setBenchmarkResult] = useState<{
    modelVersion: string;
    totalCases: number;
    passedCases: number;
    top3MatchRatePct: number;
    hybridAccuracyPct: number;
    safeAbstentionRatePct: number;
    avgLatencyMs: number;
    liveGeminiStatus: string;
  } | null>(null);

  function syncLangDom(nextLang: AppLang) {
    setLang(nextLang);
    localStorage.setItem("canineverse_lang", nextLang);
    document.cookie = `canineverse_lang=${nextLang}; path=/; max-age=31536000; SameSite=Lax`;
    document.documentElement.dir = nextLang === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = nextLang;
  }

  async function loadOverview(currentLang: AppLang = lang) {
    setLoading(true);
    setError(null);
    const res = await fetch("/api/admin/overview");
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(
        res.status === 401 || res.status === 403
          ? bi(currentLang, "الوصول مقصور على حسابات الإدارة المخوّلة والطبيب البيطري الموثق.", "Access restricted to authorized administrator accounts.")
          : j.error || bi(currentLang, "خطأ غير متوقع", "Unexpected error")
      );
      setLoading(false);
      return;
    }
    const json = await res.json();
    setData(json);
    setLoading(false);
  }

  useEffect(() => {
    const saved = localStorage.getItem("canineverse_lang");
    const detected: AppLang = saved === "en" ? "en" : "ar";
    syncLangDom(detected);
    loadOverview(detected);
  }, []);

  async function updateProviderStatus(providerId: string, verificationStatus: "verified" | "rejected") {
    await fetch("/api/admin/overview", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ providerId, verificationStatus })
    });
    loadOverview();
  }

  async function resolveReport(reportId: string, status: "resolved_removed" | "dismissed") {
    await fetch("/api/moderation", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reportId, status })
    });
    setAdminMsg(
      bi(lang, `تم تحديث البلاغ ${reportId} إلى ${status}`, `Updated report ${reportId} to ${status}`)
    );
    loadOverview();
  }

  async function issueTrustBadge(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/trust", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entityId: badgeEntityId,
        entityName: badgeEntityName,
        badgeType,
        certificateRef: badgeRef,
        issuerAuthority: badgeIssuer,
        expiresAt: badgeExpiry
      })
    });
    if (res.ok) {
      setAdminMsg(bi(lang, "تم إصدار شهادة الثقة وتوثيقها في قاعدة البيانات.", "Trust certificate issued and persisted to the registry."));
      loadOverview();
    }
  }

  async function runAiBenchmark() {
    setBenchmarkLoading(true);
    const res = await fetch("/api/ai/benchmark", { method: "POST" });
    const json = await res.json();
    setBenchmarkLoading(false);
    if (!res.ok) {
      setAdminMsg(json.error || bi(lang, "تعذر تشغيل اختبار الدقة", "Benchmark failed"));
      return;
    }
    setBenchmarkResult(json);
    setAdminMsg(
      bi(
        lang,
        `تم تشغيل اختبار الدقة (${json.passedCases}/${json.totalCases} نجح · حالة Gemini: ${json.liveGeminiStatus}).`,
        `Scanner benchmark completed (${json.passedCases}/${json.totalCases} passed · Gemini: ${json.liveGeminiStatus}).`
      )
    );
    loadOverview();
  }

  return (
    <div dir={lang === "ar" ? "rtl" : "ltr"} className="min-h-screen bg-stone-50 dark:bg-slate-950 p-6 sm:p-10">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-slate-900 dark:bg-amber-500 text-white flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-black">
                {bi(lang, "لوحة تحكم الإدارة والنمو والثقة (RBAC Admin)", "RBAC Admin, Growth & Trust Operations")}
              </h1>
              <p className="text-xs text-slate-500">
                {bi(
                  lang,
                  "مراقبة موثوقية الذكاء الاصطناعي، حماية المجتمع، شهادات التوثيق، واقتصاديات النمو.",
                  "Monitor AI safety & abstention telemetry, community moderation, trust certificates, and growth unit economics."
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {data && (
              <>
                <button
                  onClick={runAiBenchmark}
                  disabled={benchmarkLoading}
                  className="px-3.5 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <FlaskConical className="w-3.5 h-3.5" />
                  <span>{benchmarkLoading ? bi(lang, "جارٍ الاختبار...", "Running...") : bi(lang, "اختبار دقة Gemini & AI", "Run AI Benchmark")}</span>
                </button>
                <a
                  href="/api/admin/backup"
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{bi(lang, "نسخة احتياطية JSON", "DB Backup JSON")}</span>
                </a>
              </>
            )}
            <button
              onClick={() => syncLangDom(lang === "ar" ? "en" : "ar")}
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold flex items-center gap-1.5"
            >
              <Languages className="w-3.5 h-3.5 text-amber-500" />
              <span>{lang === "ar" ? "EN" : "عربي"}</span>
            </button>
            <Link href="/" className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold">
              <ArrowRight className={`w-4 h-4 ${lang === "en" ? "rotate-180" : ""}`} />
              <span>{bi(lang, "العودة للمنصة", "Back to Platform")}</span>
            </Link>
          </div>
        </div>

        {loading && <div className="p-10 text-center text-sm font-bold text-slate-500">{bi(lang, "جارٍ التحقق من الصلاحيات وتحميل البيانات...", "Verifying RBAC permissions and loading metrics...")}</div>}
        {adminMsg && <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 text-xs font-bold">{adminMsg}</div>}
        {benchmarkResult && (
          <div className="p-4 rounded-2xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div>
              <span className="text-slate-500 block">{bi(lang, "نسبة النجاح الكلية", "Overall Pass")}</span>
              <strong className="text-base font-black">{benchmarkResult.passedCases}/{benchmarkResult.totalCases}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">{bi(lang, "دقة Top-3", "Top-3 Match")}</span>
              <strong className="text-base font-black text-emerald-600">{benchmarkResult.top3MatchRatePct}%</strong>
            </div>
            <div>
              <span className="text-slate-500 block">{bi(lang, "السلالات المختلطة", "Hybrid Accuracy")}</span>
              <strong className="text-base font-black text-amber-600">{benchmarkResult.hybridAccuracyPct}%</strong>
            </div>
            <div>
              <span className="text-slate-500 block">{bi(lang, "الامتناع الآمن", "Safe Abstention")}</span>
              <strong className="text-base font-black text-sky-600">{benchmarkResult.safeAbstentionRatePct}%</strong>
            </div>
            <div>
              <span className="text-slate-500 block">{bi(lang, "حالة Gemini API", "Live Gemini Probe")}</span>
              <strong className="text-xs font-jakarta font-black">{benchmarkResult.liveGeminiStatus}</strong>
            </div>
          </div>
        )}

        {error && (
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900 text-slate-800 dark:text-slate-100 space-y-4 max-w-md mx-auto shadow-sm">
            <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-200 text-xs font-bold">
              {error}
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setLoginBusy(true);
                setLoginError(null);
                const r = await fetch("/api/auth/login", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ email: loginEmail, password: loginPassword })
                });
                const j = await r.json().catch(() => ({}));
                setLoginBusy(false);
                if (!r.ok) {
                  setLoginError(j.error || bi(lang, "بيانات الدخول غير صحيحة.", "Invalid credentials."));
                  return;
                }
                setLoginPassword("");
                loadOverview(lang);
              }}
              className="space-y-3 text-xs"
            >
              <strong className="block text-sm font-black">
                {bi(lang, "تسجيل دخول الإدارة المصرّح لها", "Authorized Administrator Sign In")}
              </strong>
              {loginError && <p className="text-rose-600 font-bold">{loginError}</p>}
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder={bi(lang, "البريد الإلكتروني الإداري", "Admin email")}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-jakarta"
              />
              <input
                type="password"
                required
                minLength={8}
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder={bi(lang, "كلمة المرور", "Password")}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-jakarta"
              />
              <button
                type="submit"
                disabled={loginBusy}
                className="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-amber-500 text-white font-bold"
              >
                {loginBusy ? bi(lang, "جارٍ التحقق...", "Verifying...") : bi(lang, "دخول إلى لوحة الإدارة", "Sign In to Admin")}
              </button>
            </form>
          </div>
        )}

        {data && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <Users className="w-5 h-5 text-amber-500 mb-2" />
                <strong className="text-2xl font-black block">{data.metrics.users}</strong>
                <span className="text-xs text-slate-500">{bi(lang, "المستخدمون", "Users")}</span>
              </div>
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <Dog className="w-5 h-5 text-sky-500 mb-2" />
                <strong className="text-2xl font-black block">{data.metrics.pets}</strong>
                <span className="text-xs text-slate-500">{bi(lang, "الكلاب المسجلة", "Registered Dogs")}</span>
              </div>
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <CalendarCheck className="w-5 h-5 text-emerald-500 mb-2" />
                <strong className="text-2xl font-black block">{data.metrics.bookings}</strong>
                <span className="text-xs text-slate-500">{bi(lang, "الحجوزات", "Bookings")}</span>
              </div>
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <ShoppingBag className="w-5 h-5 text-orange-500 mb-2" />
                <strong className="text-2xl font-black block">{data.metrics.orders}</strong>
                <span className="text-xs text-slate-500">{bi(lang, "الطلبات", "Orders")}</span>
              </div>
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <ShieldCheck className="w-5 h-5 text-indigo-500 mb-2" />
                <strong className="text-2xl font-black block">{data.metrics.adoptionApplications}</strong>
                <span className="text-xs text-slate-500">{bi(lang, "طلبات التبني", "Adoption Applications")}</span>
              </div>
            </div>

            <div className="bg-gradient-to-l from-slate-900 to-slate-800 text-white rounded-3xl p-6 border border-slate-700 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-black flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-amber-400" />
                  {bi(lang, "تحليلات النمو وموثوقية الذكاء الاصطناعي", "Growth Economics & AI Reliability Telemetry")}
                </h2>
                <span className="text-[11px] px-2.5 py-1 rounded-full bg-white/10">
                  {bi(lang, `بلاغات مفتوحة: ${data.growthAnalytics.openModerationCount}`, `Open Reports: ${data.growthAnalytics.openModerationCount}`)}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 text-xs">
                <div className="p-3 rounded-2xl bg-white/10">
                  <span className="text-slate-300 block">{bi(lang, "الاحتفاظ D7 (تقديري)", "Est. D7 Retention")}</span>
                  <strong className="text-xl font-black text-emerald-400">{data.growthAnalytics.d7RetentionProxyPct}%</strong>
                </div>
                <div className="p-3 rounded-2xl bg-white/10">
                  <span className="text-slate-300 block">{bi(lang, "التحويل للدفع", "Paid Conversion")}</span>
                  <strong className="text-xl font-black text-amber-400">{data.growthAnalytics.paidConversionPct}% ({data.growthAnalytics.paidUsers})</strong>
                </div>
                <div className="p-3 rounded-2xl bg-white/10">
                  <span className="text-slate-300 block">{bi(lang, "عمليات AI المسجلة", "AI Calls Logged")}</span>
                  <strong className="text-xl font-black">{data.growthAnalytics.aiCallsTotal}</strong>
                </div>
                <div className="p-3 rounded-2xl bg-white/10">
                  <span className="text-slate-300 block">{bi(lang, "الامتناع الآمن (Abstain)", "Safe Abstentions")}</span>
                  <strong className="text-xl font-black text-sky-300">{data.growthAnalytics.aiAbstainedCount}</strong>
                </div>
                <div className="p-3 rounded-2xl bg-white/10">
                  <span className="text-slate-300 block">{bi(lang, "متوسط زمن AI", "Avg AI Latency")}</span>
                  <strong className="text-xl font-black font-jakarta">{data.growthAnalytics.avgLatencyMs}ms</strong>
                </div>
                <div className="p-3 rounded-2xl bg-white/10">
                  <span className="text-slate-300 block">{bi(lang, "تكلفة AI المسجلة", "Logged AI Cost")}</span>
                  <strong className="text-xl font-black font-jakarta">${data.growthAnalytics.aiTotalCostUsd}</strong>
                </div>
              </div>
              {data.intelligenceStats && (
                <div className="pt-3 border-t border-white/10 flex flex-wrap gap-3 text-[11px] font-bold">
                  <span className="px-3 py-1 rounded-xl bg-sky-500/20 text-sky-200">{bi(lang, "أدلة Observed:", "Observed Nodes:")} {data.intelligenceStats.observedCount}</span>
                  <span className="px-3 py-1 rounded-xl bg-purple-500/20 text-purple-200">{bi(lang, "استنتاجات Inferred:", "Inferred Nodes:")} {data.intelligenceStats.inferredCount}</span>
                  <span className="px-3 py-1 rounded-xl bg-emerald-500/20 text-emerald-200">{bi(lang, "موثق Validated:", "Validated Nodes:")} {data.intelligenceStats.validatedCount}</span>
                  <span className="px-3 py-1 rounded-xl bg-amber-500/20 text-amber-200">
                    {bi(lang, `التجارب: ${data.intelligenceStats.experimentsTotal} (نتائج موثقة: ${data.intelligenceStats.validatedOutcomesCount})`, `Experiments: ${data.intelligenceStats.experimentsTotal} (Validated: ${data.intelligenceStats.validatedOutcomesCount})`)}
                  </span>
                  <span className="px-3 py-1 rounded-xl bg-indigo-500/20 text-indigo-200">{bi(lang, "ملفات موافقة لـ Cross-Dog:", "Opted-in Cross-Dog Pets:")} {data.intelligenceStats.consentingResearchPetsCount}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 space-y-4">
                <h2 className="text-base font-black flex items-center gap-2"><Flag className="w-5 h-5 text-rose-500" /> {bi(lang, "طابور حماية المجتمع ومكافحة الاحتيال", "Community Safety & Fraud Moderation Queue")}</h2>
                <div className="space-y-2.5 max-h-72 overflow-y-auto text-xs">
                  {data.moderationReports.map((rep) => (
                    <div key={rep.id} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold text-[10px]">{rep.reason}</span>
                          <span className="font-jakarta text-slate-400">{rep.targetType}:{rep.targetId}</span>
                        </div>
                        <p className="text-slate-600 dark:text-slate-300">{rep.details}</p>
                        <span className="text-[10px] font-bold text-amber-600">{bi(lang, "الحالة:", "Status:")} {rep.status}</span>
                      </div>
                      {rep.status === "open" && (
                        <div className="flex gap-1 shrink-0">
                          <button onClick={() => resolveReport(rep.id, "resolved_removed")} className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white font-bold">{bi(lang, "إزالة", "Remove")}</button>
                          <button onClick={() => resolveReport(rep.id, "dismissed")} className="px-2.5 py-1.5 rounded-lg bg-slate-600 text-white font-bold">{bi(lang, "رفض", "Dismiss")}</button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 space-y-4">
                <h2 className="text-base font-black flex items-center gap-2"><Award className="w-5 h-5 text-emerald-500" /> {bi(lang, "نظام الثقة وتوثيق الشهادات بصلاحية انتهاء", "Trust Badges & Expiring Certificates")}</h2>
                <form onSubmit={issueTrustBadge} className="grid grid-cols-2 gap-2 text-xs">
                  <input value={badgeEntityId} onChange={(e) => setBadgeEntityId(e.target.value)} placeholder={bi(lang, "معرف الجهة (prov-2)", "Entity ID (prov-2)")} className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" required />
                  <input value={badgeEntityName} onChange={(e) => setBadgeEntityName(e.target.value)} placeholder={bi(lang, "اسم الجهة", "Entity Name")} className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" required />
                  <select value={badgeType} onChange={(e) => setBadgeType(e.target.value as typeof badgeType)} className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold">
                    <option value="verified_vet">{BADGE_LABELS.verified_vet[lang]}</option>
                    <option value="verified_provider">{BADGE_LABELS.verified_provider[lang]}</option>
                    <option value="verified_shelter">{BADGE_LABELS.verified_shelter[lang]}</option>
                    <option value="verified_seller">{BADGE_LABELS.verified_seller[lang]}</option>
                  </select>
                  <input value={badgeRef} onChange={(e) => setBadgeRef(e.target.value)} placeholder={bi(lang, "رقم الشهادة", "Certificate Ref")} className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" required />
                  <input value={badgeIssuer} onChange={(e) => setBadgeIssuer(e.target.value)} placeholder={bi(lang, "الجهة المانحة", "Issuer Authority")} className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" required />
                  <input type="date" value={badgeExpiry} onChange={(e) => setBadgeExpiry(e.target.value)} className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" required />
                  <button type="submit" className="col-span-2 py-2 rounded-xl bg-emerald-600 text-white font-bold">{bi(lang, "إصدار شهادة ثقة", "Issue Trust Certificate")}</button>
                </form>
                <div className="space-y-1.5 max-h-40 overflow-y-auto text-xs">
                  {data.trustBadges.map((tb) => (
                    <div key={tb.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 flex justify-between items-center">
                      <span>
                        <strong>{tb.entityName}</strong> ·{" "}
                        {BADGE_LABELS[tb.badgeType as TrustBadgeType]?.[lang] || tb.badgeType} ({tb.certificateRef})
                      </span>
                      <span className="font-jakarta text-[11px] text-emerald-600">{bi(lang, "ينتهي:", "Expires:")} {tb.expiresAt}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 space-y-4">
                <h2 className="text-base font-black">{bi(lang, "طابور التحقق من مقدمي الخدمات", "Service Provider Verification Queue")}</h2>
                <div className="space-y-2.5">
                  {data.providers.map((p) => (
                    <div key={p.id} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 flex items-center justify-between gap-3 text-xs">
                      <div>
                        <strong className="block">{p.nameAr}</strong>
                        <span className="text-slate-500">{p.roleAr} · {p.cityAr} · {bi(lang, "رخصة:", "License:")} {p.licenseRef || "—"}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 font-bold">{p.verificationStatus}</span>
                        <button onClick={() => updateProviderStatus(p.id, "verified")} className="p-1.5 rounded-lg bg-emerald-600 text-white" title={bi(lang, "اعتماد", "Approve")}>
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => updateProviderStatus(p.id, "rejected")} className="p-1.5 rounded-lg bg-rose-600 text-white" title={bi(lang, "رفض", "Reject")}>
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 space-y-4">
                <h2 className="text-base font-black flex items-center gap-2"><Cpu className="w-5 h-5 text-sky-500" /> {bi(lang, "سجل تقييمات الذكاء الاصطناعي والتدقيق (AI Eval & Audit)", "AI Evaluation & Security Audit Trail")}</h2>
                <div className="space-y-2 max-h-72 overflow-y-auto text-xs">
                  {data.aiEvalLogs.map((ev) => (
                    <div key={ev.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-between">
                      <span><strong className="font-jakarta text-sky-600">{ev.modelVersion}</strong> ({ev.feature}) · {bi(lang, "ثقة", "Conf")} {ev.confidencePct}%</span>
                      <span className="text-[11px] font-bold">{ev.abstained ? bi(lang, "امتناع آمن", "Safe Abstain") : bi(lang, "مقبول", "Accepted")} · {ev.latencyMs}ms</span>
                    </div>
                  ))}
                  {data.auditLogs.map((log) => (
                    <div key={log.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-between gap-2">
                      <div>
                        <strong className="font-jakarta text-amber-600">{log.action}</strong>
                        <span className="block text-[11px] text-slate-500">{log.actorRole} → {log.targetType} ({log.targetId})</span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-jakarta">{log.createdAt.slice(0, 16)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
