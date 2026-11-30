"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Dog, Compass, Stethoscope, FileHeart, Briefcase, Award, Sparkles, ShieldCheck, Moon, Sun, LogOut, UserCheck, Globe2, Bell } from "lucide-react";
import { AuthModal, AuthUser } from "@/components/AuthModal";
import { BreedsHub } from "@/components/BreedsHub";
import { ClinicHub } from "@/components/ClinicHub";
import { TrainingAndChallengesHub } from "@/components/TrainingAndChallengesHub";
import { ViralStudioHub } from "@/components/ViralStudioHub";
import { AiAndPassportHub } from "@/components/AiAndPassportHub";
import { MarketplaceAndCommunityHub } from "@/components/MarketplaceAndCommunityHub";
import { CanineverseSignatureHub } from "@/components/CanineverseSignatureHub";
import { COUNTRY_PROFILES, UI_DICTIONARY, bi, type CountryCode } from "@/modules/i18n/localization";

type MainTab = "breeds" | "clinic" | "training" | "viral" | "passport" | "market" | "signature";

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<MainTab>("breeds");
  const [lang, setLang] = useState<"ar" | "en">("ar");
  const [country, setCountry] = useState<CountryCode>("SA");
  const [dark, setDark] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifs, setNotifs] = useState<Array<{ id: string; category: string; titleAr: string; bodyAr: string; isRead: boolean }>>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pushMsg, setPushMsg] = useState<string | null>(null);
  const [pushSubscribed, setPushSubscribed] = useState(false);

  function selectTab(nextTab: MainTab) {
    setActiveTab(nextTab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", nextTab);
      window.history.replaceState({}, "", url.toString());
    }
  }

  function applyLangDom(targetLang: "ar" | "en") {
    document.documentElement.dir = targetLang === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = targetLang;
    document.title =
      targetLang === "en"
        ? "Canineverse | Global Living Dog Intelligence & Care Platform"
        : "Canineverse | عالم الكلاب — المنصة العالمية لصحة وتدريب ومجتمع الكلاب";
    document.cookie = `canineverse_lang=${targetLang}; path=/; max-age=31536000`;
  }

  function loadNotifications() {
    fetch("/api/notifications")
      .then((r) => r.json())
      .then((d) => {
        setNotifs(d.notifications || []);
        setUnreadCount(d.unreadCount || 0);
      })
      .catch(() => {});
  }

  useEffect(() => {
    const savedTheme = localStorage.getItem("canineverse_theme");
    const savedLang = localStorage.getItem("canineverse_lang") as "ar" | "en" | null;
    const savedCountry = localStorage.getItem("canineverse_country") as CountryCode | null;
    if (savedTheme === "dark") {
      document.documentElement.classList.add("dark");
      setDark(true);
    }
    if (savedLang === "en" || savedLang === "ar") {
      setLang(savedLang);
      applyLangDom(savedLang);
    }
    if (savedCountry && COUNTRY_PROFILES[savedCountry]) {
      setCountry(savedCountry);
    }

    const qTab = new URLSearchParams(window.location.search).get("tab") as MainTab | null;
    if (qTab && ["breeds", "clinic", "training", "viral", "passport", "market", "signature"].includes(qTab)) {
      setActiveTab(qTab);
    }

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").then(async (reg) => {
        const sub = await reg.pushManager?.getSubscription().catch(() => null);
        if (sub) setPushSubscribed(true);
      }).catch(() => {});
    }

    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (d.user) {
          setUser(d.user);
          if (d.user.countryCode && COUNTRY_PROFILES[d.user.countryCode as CountryCode]) {
            setCountry(d.user.countryCode as CountryCode);
          }
          loadNotifications();
        }
      })
      .catch(() => {});
  }, []);

  function changeCountry(nextCountry: CountryCode) {
    setCountry(nextCountry);
    localStorage.setItem("canineverse_country", nextCountry);
    if (user) {
      fetch("/api/auth/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ countryCode: nextCountry }) });
    }
  }

  async function markAllNotifsRead() {
    await fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) });
    loadNotifications();
  }

  function urlBase64ToUint8Array(base64String: string) {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
    return outputArray;
  }

  async function enableFreePush() {
    if (typeof window === "undefined" || !("Notification" in window) || !("serviceWorker" in navigator)) {
      setPushMsg(bi(lang, "المتصفح لا يدعم إشعارات Web Push.", "Browser does not support Web Push."));
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm !== "granted") {
      setPushMsg(bi(lang, "لم تُمنح صلاحية الإشعارات في المتصفح.", "Notification permission was not granted."));
      return;
    }
    const reg = await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;
    const vapidMeta = await fetch("/api/notifications/push").then((r) => r.json()).catch(() => ({}));
    const publicKey = (vapidMeta.publicKey || process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "").trim();

    if ("PushManager" in window && publicKey) {
      try {
        let sub = await reg.pushManager.getSubscription();
        if (!sub) {
          sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(publicKey)
          });
        }
        const raw = sub.toJSON();
        const saveRes = await fetch("/api/notifications/push", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            endpoint: raw.endpoint,
            keys: { p256dh: raw.keys?.p256dh, auth: raw.keys?.auth }
          })
        });
        if (saveRes.ok) {
          setPushSubscribed(true);
          setPushMsg(bi(lang, "تم الاشتراك الفعلي في Web Push وحفظ العنوان بالخادم!", "Web Push subscribed and saved on server!"));
          return;
        }
      } catch {
        // Fall through to honest local notification preview if push service is blocked in browser
      }
    }

    const firstAlert = notifs[0];
    await reg.showNotification(firstAlert?.titleAr || "Canineverse Care Alert", {
      body: firstAlert?.bodyAr || bi(lang, "معاينة إشعار محلي داخل المتصفح فقط.", "Local browser notification preview only."),
      icon: "/icons/icon-192.png",
      tag: "canineverse-local-preview"
    });
    setPushMsg(bi(lang, "تم عرض معاينة محلية للإشعار (الخادم أو المتصفح لم يكملا اشتراك Push).", "Local notification preview shown (browser push channel unavailable here)."));
  }

  async function disablePush() {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.getRegistration("/sw.js");
      const sub = await reg?.pushManager?.getSubscription().catch(() => null);
      const endpoint = sub?.endpoint;
      if (sub) await sub.unsubscribe().catch(() => {});
      await fetch("/api/notifications/push", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint })
      }).catch(() => {});
    }
    setPushSubscribed(false);
    setPushMsg(bi(lang, "تم إلغاء اشتراك الإشعارات وحذفه من الخادم.", "Push subscription removed."));
  }

  function toggleDark() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("canineverse_theme", next ? "dark" : "light");
    if (user) {
      fetch("/api/auth/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ preferredTheme: next ? "dark" : "light" }) });
    }
  }

  function toggleLang() {
    const next = lang === "ar" ? "en" : "ar";
    setLang(next);
    applyLangDom(next);
    localStorage.setItem("canineverse_lang", next);
    if (user) {
      fetch("/api/auth/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ preferredLang: next }) });
    }
  }

  async function logout() {
    await fetch("/api/auth/me", { method: "DELETE" });
    setUser(null);
  }

  const dict = UI_DICTIONARY[lang];
  const navItems: Array<{ id: MainTab; label: string; icon: typeof Compass }> = [
    { id: "breeds", label: dict.tabs.breeds, icon: Compass },
    { id: "clinic", label: dict.tabs.clinic, icon: Stethoscope },
    { id: "training", label: dict.tabs.training, icon: Award },
    { id: "viral", label: dict.tabs.viral, icon: Sparkles },
    { id: "passport", label: dict.tabs.passport, icon: FileHeart },
    { id: "market", label: dict.tabs.market, icon: Briefcase },
    { id: "signature", label: dict.tabs.signature, icon: Globe2 }
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 shrink-0">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-600 text-white flex items-center justify-center shadow-lg">
                <Dog className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-lg sm:text-xl font-black">Canineverse</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold">Global SaaS</span>
                </div>
                <p className="text-[11px] text-slate-500 hidden sm:block">{dict.brandSubtitle}</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-xs shrink-0 relative">
              <select
                value={country}
                onChange={(e) => changeCountry(e.target.value as CountryCode)}
                aria-label={bi(lang, "الدولة والعملة", "Country and Currency")}
                className="px-2 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold text-[11px]"
              >
                {(Object.keys(COUNTRY_PROFILES) as CountryCode[]).map((c) => (
                  <option key={c} value={c}>
                    {c} · {COUNTRY_PROFILES[c].currencyCode}
                  </option>
                ))}
              </select>

              {user && (
                <div className="relative">
                  <button
                    onClick={() => { setNotifOpen(!notifOpen); loadNotifications(); }}
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 relative"
                    title={bi(lang, "الإشعارات الذكية", "Smart Notifications")}
                  >
                    <Bell className="w-4 h-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[9px] font-black flex items-center justify-center">
                        {unreadCount}
                      </span>
                    )}
                  </button>
                  {notifOpen && (
                    <div className="absolute end-0 mt-2 w-72 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-3 space-y-2 z-50">
                      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                        <strong className="text-xs font-black">{bi(lang, "مركز الإشعارات الذكي", "Smart Notifications")}</strong>
                        <button onClick={markAllNotifsRead} className="text-[10px] text-amber-600 font-bold">{bi(lang, "تحديد كمقروء", "Mark all read")}</button>
                      </div>
                      <button
                        onClick={pushSubscribed ? disablePush : enableFreePush}
                        className={`w-full py-1.5 px-2.5 rounded-xl text-[10px] font-bold text-center ${
                          pushSubscribed
                            ? "bg-rose-500/15 text-rose-700 dark:text-rose-300 hover:bg-rose-500/25"
                            : "bg-amber-500/15 text-amber-700 dark:text-amber-300 hover:bg-amber-500/25"
                        }`}
                      >
                        {pushSubscribed
                          ? bi(lang, "إلغاء اشتراك إشعارات Web Push", "Unsubscribe Web Push Alerts")
                          : bi(lang, "تفعيل اشتراك Web Push عبر الخادم (أو معاينة محلية)", "Subscribe Web Push Alerts")}
                      </button>
                      {pushMsg && <p className="text-[10px] text-emerald-600 font-bold">{pushMsg}</p>}
                      <div className="space-y-1.5 max-h-60 overflow-y-auto">
                        {notifs.map((n) => (
                          <div key={n.id} className={`p-2 rounded-xl text-[11px] ${n.isRead ? "bg-slate-50 dark:bg-slate-800/50 text-slate-400" : "bg-amber-50 dark:bg-amber-950/30 font-semibold"}`}>
                            <strong className="block">{n.titleAr}</strong>
                            <span className="text-[10px] block">{n.bodyAr}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <Link href="/admin" className="hidden sm:inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 font-bold hover:border-amber-500">
                <ShieldCheck className="w-4 h-4 text-amber-500" />
                <span>Admin</span>
              </Link>

              {user ? (
                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold">
                  <UserCheck className="w-4 h-4" />
                  <span className="hidden xl:inline">{user.name}</span>
                  <button onClick={logout} className="p-1 hover:text-rose-500" title={bi(lang, "خروج", "Sign Out")}><LogOut className="w-3.5 h-3.5" /></button>
                </div>
              ) : (
                <button onClick={() => setAuthOpen(true)} className="px-3 py-2 rounded-xl bg-slate-900 dark:bg-amber-500 text-white font-bold">
                  {bi(lang, "دخول / حساب", "Sign In")}
                </button>
              )}

              <button onClick={toggleLang} className="px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-700 font-bold">{lang === "ar" ? "EN" : "AR"}</button>
              <button onClick={toggleDark} className="p-2 rounded-xl border border-slate-200 dark:border-slate-700">{dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}</button>
            </div>
          </div>

          <nav className="hidden lg:flex items-center justify-center gap-1 pb-2.5">
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl text-xs font-bold">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => selectTab(item.id)}
                    className={`whitespace-nowrap px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all ${
                      activeTab === item.id ? "bg-amber-500 text-white" : "text-slate-600 dark:text-slate-300 hover:text-amber-600"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5">
        <div className="rounded-3xl p-4 sm:p-5 bg-gradient-to-l from-slate-900 via-slate-900 to-amber-950 text-white border border-slate-800 shadow-lg flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-black">Canineverse Intelligence Core</span>
              <span className="text-[11px] text-amber-200 font-bold">Observed → Inferred → Validated</span>
            </div>
            <h1 className="text-base sm:text-lg font-black">
              {bi(
                lang,
                "ليس مجرد تطبيق عناية بالكلاب — نظام ذكاء حي وتوأم رقمي يتعلم من استجابة كلبك الفعلية",
                "Not Another Dog Care App — A Closed-Loop Living Intelligence System for Every Dog"
              )}
            </h1>
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-bold shrink-0">
            <button
              onClick={() => {
                if (user) {
                  selectTab("passport");
                } else {
                  setAuthOpen(true);
                }
              }}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white"
            >
              {user
                ? bi(lang, "افتح مختبر التوأم الرقمي ←", "Open Digital Twin Lab →")
                : bi(lang, "سجّل دخولك لفتح التوأم الرقمي ←", "Sign In to Open Digital Twin Lab →")}
            </button>
            <button
              onClick={() => selectTab("clinic")}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15"
            >
              {bi(lang, "فاحص الطوارئ والسمّية (مجاني 100%)", "Emergency & Toxicity Checker (100% Free)")}
            </button>
          </div>
        </div>

        <div className="flex lg:hidden gap-2 overflow-x-auto pb-2 text-xs font-bold">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => selectTab(item.id)}
              className={`px-3 py-1.5 rounded-lg shrink-0 ${activeTab === item.id ? "bg-amber-500 text-white" : "bg-white dark:bg-slate-900"}`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {activeTab === "breeds" && <BreedsHub lang={lang} />}
        {activeTab === "clinic" && <ClinicHub lang={lang} user={user} />}
        {activeTab === "training" && <TrainingAndChallengesHub user={user} lang={lang} onOpenLab={() => selectTab("passport")} />}
        {activeTab === "viral" && <ViralStudioHub user={user} lang={lang} />}
        {activeTab === "passport" && (
          <AiAndPassportHub
            user={user}
            lang={lang}
            onOpenAuth={() => setAuthOpen(true)}
            onAuthenticated={(u) => {
              setUser(u);
              loadNotifications();
            }}
          />
        )}
        {activeTab === "market" && <MarketplaceAndCommunityHub user={user} lang={lang} country={country} onOpenAuth={() => setAuthOpen(true)} />}
        {activeTab === "signature" && <CanineverseSignatureHub user={user} lang={lang} onOpenAuth={() => setAuthOpen(true)} />}
      </main>

      <footer className="mt-10 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <strong className="font-black text-slate-800 dark:text-slate-100">Canineverse</strong>
            <p className="text-[11px] text-slate-500 max-w-xl">
              {bi(
                lang,
                "منصة إرشادية لصحة وتدريب وسلالات الكلاب — المعلومات الطبية والسمّية وتقديرات السفر إرشادية ولا تغني عن استشارة الطبيب البيطري المرخص.",
                "Educational canine wellness, breed registry, and care platform — clinical calculators and travel summaries do not replace licensed veterinary judgment."
              )}
            </p>
          </div>
          <nav className="flex flex-wrap gap-4 font-bold text-slate-600 dark:text-slate-300">
            <Link href="/privacy" className="hover:text-amber-600">{bi(lang, "سياسة الخصوصية", "Privacy Policy")}</Link>
            <Link href="/terms" className="hover:text-amber-600">{bi(lang, "شروط الاستخدام", "Terms of Use")}</Link>
            <Link href="/refund-policy" className="hover:text-amber-600">{bi(lang, "سياسة الاسترداد", "Refund Policy")}</Link>
            <Link href="/contact" className="hover:text-amber-600">{bi(lang, "تواصل معنا", "Contact")}</Link>
          </nav>
        </div>
      </footer>

      <AuthModal
        open={authOpen}
        lang={lang}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={(u) => {
          setUser(u);
          loadNotifications();
        }}
      />
    </div>
  );
}
