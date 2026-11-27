"use client";

import { useState } from "react";
import { Stethoscope, CheckCircle2 } from "lucide-react";
import { bi, type AppLang } from "@/modules/i18n/localization";

export function VetValidationClient({
  petId,
  petName,
  vetGrantToken,
  lang = "ar"
}: {
  petId: string;
  petName: string;
  vetGrantToken: string;
  lang?: AppLang;
}) {
  const [recordType, setRecordType] = useState<"visit" | "vaccine" | "medication" | "allergy">("visit");
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function submitVetValidation(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    const res = await fetch(`/api/pets/${petId}/records`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-vet-grant-token": vetGrantToken
      },
      body: JSON.stringify({ type: "medical", recordType, title, notes, vetGrantToken })
    });
    const j = await res.json();
    if (!res.ok) {
      setErr(
        j.error ||
          bi(
            lang,
            "يتطلب الاعتماد تسجيل الدخول بحساب طبيب بيطري موثق (vet@canineverse.app).",
            "Signing requires a Verified Veterinarian session (vet@canineverse.app)."
          )
      );
      return;
    }
    setTitle("");
    setNotes("");
    setMsg(
      bi(
        lang,
        "تم اعتماد السجل الطبي وإضافته كعقدة Validated في شبكة الأدلة لملف الكلب.",
        "Clinical record validated and promoted as a Validated Evidence Node on this dog's graph."
      )
    );
  }

  return (
    <div dir={lang === "ar" ? "rtl" : "ltr"} className={`p-4 rounded-2xl bg-sky-950/60 border border-sky-400/30 ${lang === "ar" ? "text-right" : "text-left"} space-y-3 text-xs`}>
      <div className="flex items-center justify-between gap-2">
        <strong className="text-sky-200 flex items-center gap-1.5">
          <Stethoscope className="w-4 h-4 text-sky-400" />
          {bi(lang, `بوابة التوثيق الطبي المباشر للطبيب البيطري — ${petName}`, `Direct Veterinary Validation Portal — ${petName}`)}
        </strong>
        <span className="px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 text-[10px] font-bold">vet_validate granted</span>
      </div>
      <form onSubmit={submitVetValidation} className="space-y-2">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <select
            value={recordType}
            onChange={(e) => setRecordType(e.target.value as typeof recordType)}
            className="p-2 rounded-xl bg-slate-900 border border-white/15 text-white font-bold"
          >
            <option value="visit">{bi(lang, "كشف بيطري معتمد", "Verified Vet Exam")}</option>
            <option value="vaccine">{bi(lang, "تطعيم موثق", "Certified Vaccination")}</option>
            <option value="medication">{bi(lang, "وصفة / وقاية", "Prescription / Prevention")}</option>
            <option value="allergy">{bi(lang, "توثيق حساسية مؤكدة", "Confirmed Allergy Note")}</option>
          </select>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={bi(lang, "عنوان التوثيق البيطري...", "Clinical verification title...")}
            required
            minLength={3}
            className="sm:col-span-2 p-2 rounded-xl bg-slate-900 border border-white/15 text-white"
          />
        </div>
        <input
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={bi(lang, "ملاحظات الطبيب (اختياري)...", "Clinician notes (optional)...")}
          className="w-full p-2 rounded-xl bg-slate-900 border border-white/15 text-white"
        />
        <button type="submit" className="w-full py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-bold flex items-center justify-center gap-1.5">
          <CheckCircle2 className="w-4 h-4" />
          {bi(lang, "اعتماد طبي موثّق (Validated)", "Sign & Promote as Validated Record")}
        </button>
      </form>
      {msg && <p className="text-emerald-300 font-bold">{msg}</p>}
      {err && <p className="text-rose-300 font-bold">{err}</p>}
    </div>
  );
}
