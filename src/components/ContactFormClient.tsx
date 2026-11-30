"use client";

import { useState } from "react";
import { bi, type AppLang } from "@/modules/i18n/localization";

export function ContactFormClient({ lang }: { lang: AppLang }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState<"privacy" | "medical_feedback" | "billing_refund" | "general">("privacy");
  const [message, setMessage] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatusMsg(null);
    const res = await fetch("/api/support", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, topic, message })
    });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setStatusMsg(j.error || bi(lang, "تعذر إرسال الطلب.", "Failed to submit request."));
      return;
    }
    setName("");
    setEmail("");
    setMessage("");
    setStatusMsg(bi(lang, `تم استلام رسالتك بنجاح برقم مرجعي: ${j.ticketId}`, `Message received successfully. Ticket ID: ${j.ticketId}`));
  }

  return (
    <form onSubmit={onSubmit} className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 text-xs">
      <h2 className="text-base font-black">{bi(lang, "نموذج التواصل المباشر وطلبات الخصوصية", "Direct Support & Privacy Request Form")}</h2>
      {statusMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 font-bold">
          {statusMsg}
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="contact-name" className="block font-bold mb-1">{bi(lang, "الاسم:", "Name:")}</label>
          <input id="contact-name" name="name" autoComplete="name" required minLength={2} value={name} onChange={(e) => setName(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
        </div>
        <div>
          <label htmlFor="contact-email" className="block font-bold mb-1">{bi(lang, "البريد الإلكتروني:", "Email:")}</label>
          <input id="contact-email" name="email" type="email" inputMode="email" autoComplete="email" spellCheck={false} required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-jakarta" />
        </div>
      </div>
      <div>
        <label htmlFor="contact-topic" className="block font-bold mb-1">{bi(lang, "موضوع الطلب:", "Topic:")}</label>
        <select id="contact-topic" name="topic" value={topic} onChange={(e) => setTopic(e.target.value as typeof topic)} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold">
          <option value="privacy">{bi(lang, "طلب تصدير / حذف البيانات / سحب الموافقة البحثية", "Data Export / Deletion / Withdraw Research Consent")}</option>
          <option value="medical_feedback">{bi(lang, "مراجعة محتوى بيطري أو سلالات", "Veterinary Content / Breed Standard Feedback")}</option>
          <option value="billing_refund">{bi(lang, "الحجوزات أو طلبات الاسترداد", "Bookings / Refund Request")}</option>
          <option value="general">{bi(lang, "استفسار عام", "General Inquiry")}</option>
        </select>
      </div>
      <div>
        <label htmlFor="contact-message" className="block font-bold mb-1">{bi(lang, "التفاصيل:", "Message:")}</label>
        <textarea id="contact-message" name="message" required minLength={10} rows={4} value={message} onChange={(e) => setMessage(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
      </div>
      <button type="submit" disabled={busy} className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold">
        {busy ? bi(lang, "جارٍ الإرسال…", "Sending…") : bi(lang, "إرسال الطلب", "Submit Request")}
      </button>
    </form>
  );
}
