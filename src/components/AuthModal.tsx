"use client";

import { useEffect, useRef, useState } from "react";
import { X, Lock, UserPlus } from "lucide-react";
import { bi, type AppLang } from "@/modules/i18n/localization";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: "user" | "provider" | "verified_vet" | "admin";
  subscriptionTier: string;
}

interface AuthModalProps {
  open: boolean;
  lang?: AppLang;
  onClose: () => void;
  onAuthenticated: (user: AuthUser) => void;
}

export function AuthModal({ open, lang = "ar", onClose, onAuthenticated }: AuthModalProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeBtnRef.current?.focus();
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
    const payload = mode === "login" ? { email, password } : { name, email, password };

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const json = await res.json();
    setSubmitting(false);

    if (!res.ok) {
      setError(json.error || bi(lang, "حدث خطأ غير متوقع", "An unexpected error occurred"));
      return;
    }
    onAuthenticated(json.user);
    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-heading"
      onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overscroll-contain"
    >
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 id="auth-modal-heading" className="text-lg font-black flex items-center gap-2">
            {mode === "login" ? <Lock className="w-5 h-5 text-amber-500" aria-hidden="true" /> : <UserPlus className="w-5 h-5 text-amber-500" aria-hidden="true" />}
            <span>{mode === "login" ? bi(lang, "تسجيل الدخول إلى Canineverse", "Sign In to Canineverse") : bi(lang, "إنشاء حساب جديد", "Create Account")}</span>
          </h3>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label={bi(lang, "إغلاق نافذة الدخول", "Close sign in dialog")}
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex gap-2 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-bold">
          <button
            type="button"
            onClick={() => setMode("login")}
            className={`flex-1 py-2 rounded-lg ${mode === "login" ? "bg-white dark:bg-slate-900 shadow-sm" : "text-slate-500"}`}
          >
            {bi(lang, "دخول", "Sign In")}
          </button>
          <button
            type="button"
            onClick={() => setMode("register")}
            className={`flex-1 py-2 rounded-lg ${mode === "register" ? "bg-white dark:bg-slate-900 shadow-sm" : "text-slate-500"}`}
          >
            {bi(lang, "حساب جديد", "Register")}
          </button>
        </div>

        {error && <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-200 text-xs font-bold">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          {mode === "register" && (
            <div>
              <label htmlFor="auth-full-name" className="block font-bold mb-1">{bi(lang, "الاسم الكامل:", "Full Name:")}</label>
              <input
                id="auth-full-name"
                name="name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
          )}
          <div>
            <label htmlFor="auth-email" className="block font-bold mb-1">{bi(lang, "البريد الإلكتروني:", "Email:")}</label>
            <input
              id="auth-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              spellCheck={false}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-jakarta"
            />
          </div>
          <div>
            <label htmlFor="auth-password" className="block font-bold mb-1">{bi(lang, "كلمة المرور:", "Password:")}</label>
            <input
              id="auth-password"
              name="password"
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-jakarta"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm"
          >
            {submitting
              ? bi(lang, "جارٍ التنفيذ…", "Submitting…")
              : mode === "login"
                ? bi(lang, "دخول آمن", "Secure Sign In")
                : bi(lang, "إنشاء الحساب", "Create Account")}
          </button>
        </form>

        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-[11px] space-y-1 text-slate-600 dark:text-slate-300">
          <strong className="block text-slate-800 dark:text-slate-100">
            {bi(lang, "حسابات آمنة ومشفرة", "Encrypted Accounts & Privacy")}
          </strong>
          <p className="leading-relaxed">
            {bi(
              lang,
              "بيانات كلبك وسجلاته محمية بجلسات مشفرة (HMAC-SHA256 HttpOnly). راجع ",
              "Your dog's profile and records are protected with encrypted HttpOnly sessions. Review our "
            )}
            <a href="/privacy" className="text-amber-600 font-bold underline">
              {bi(lang, "سياسة الخصوصية", "Privacy Policy")}
            </a>{" "}
            {bi(lang, "و", "and ")}{" "}
            <a href="/terms" className="text-amber-600 font-bold underline">
              {bi(lang, "شروط الاستخدام", "Terms of Use")}
            </a>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
