"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bot, FileHeart, QrCode, Share2, Plus, AlertTriangle, Printer, Activity, Shield, Sparkles } from "lucide-react";
import type { AuthUser } from "./AuthModal";
import { IntelligenceLabSection } from "./IntelligenceLabSection";
import { bi, localizeKnownDogField, type AppLang } from "@/modules/i18n/localization";

interface PetItem {
  id: string;
  name: string;
  breedLabel: string;
  dob: string;
  weightKg: number;
  microchip: string;
  vetPhone: string;
  avatarUrl: string;
  personalityTag: string;
  qrPublicToken: string;
  isLost: boolean;
  lostLastSeen: string | null;
  walkMinutesToday?: number;
  trainingCompletedCount?: number;
  weights: Array<{ id: string; weightKg: number; recordedAt: string; note?: string | null }>;
  records: Array<{ id: string; recordType: string; title: string; recordedAt: string; vetSignedBy: string | null }>;
}

export function AiAndPassportHub({
  user,
  lang = "ar",
  onOpenAuth,
  onAuthenticated
}: {
  user: AuthUser | null;
  lang?: AppLang;
  onOpenAuth: () => void;
  onAuthenticated?: (user: AuthUser) => void;
}) {
  const [pets, setPets] = useState<PetItem[]>([]);
  const [activePetId, setActivePetId] = useState<string | null>(null);
  const [newPetOpen, setNewPetOpen] = useState(false);

  const [name, setName] = useState("");
  const [breedLabel, setBreedLabel] = useState("");
  const [dob, setDob] = useState("2025-05-01");
  const [weightKg, setWeightKg] = useState("15");
  const [personalityTag, setPersonalityTag] = useState("المستكشف الودود");

  const [newWeight, setNewWeight] = useState("");
  const [medTitle, setMedTitle] = useState("");
  const [vetShareUrl, setVetShareUrl] = useState<string | null>(null);
  const [lostLocation, setLostLocation] = useState("");

  const [aiQuestion, setAiQuestion] = useState("");
  const [aiResponse, setAiResponse] = useState<{
    answerAr: string;
    confidenceNoteAr: string;
    emergencyRedirect: boolean;
    disclaimerAr: string;
  } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [recClimate, setRecClimate] = useState<"hot" | "moderate" | "cold">("hot");
  const [recActivity, setRecActivity] = useState<"low" | "moderate" | "high">("moderate");
  const [recResult, setRecResult] = useState<{
    privacyFirewall: string;
    privacyNoticeAr: string;
    privacyNoticeEn?: string;
    recommendedProducts: Array<{
      product: { id: string; nameAr: string; nameEn?: string; category: string; price: number };
      relevance: number;
      reasonAr: string;
      reasonEn?: string;
    }>;
  } | null>(null);

  async function loadPets() {
    const res = await fetch("/api/pets");
    const json = await res.json();
    setPets(json.pets || []);
    if (json.pets?.length && !activePetId) {
      setActivePetId(json.pets[0].id);
    }
  }

  useEffect(() => {
    loadPets();
  }, [user]);

  const activePet = pets.find((p) => p.id === activePetId) || pets[0] || null;

  async function handleCreatePet(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg(null);
    const res = await fetch("/api/pets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, breedLabel, dob, weightKg: Number(weightKg), personalityTag })
    });
    const json = await res.json();
    if (!res.ok) {
      setStatusMsg(json.error || bi(lang, "تعذر إنشاء الملف", "Could not create profile"));
      return;
    }
    setNewPetOpen(false);
    setName("");
    setBreedLabel("");
    await loadPets();
    setActivePetId(json.id);
    setStatusMsg(bi(lang, "تم حفظ ملف الكلب وتوليد بطاقة QR الخاصة به.", "Dog profile & QR identity saved in database."));
  }

  async function handlePetAction(payload: Record<string, unknown>) {
    if (!activePet) return;
    const res = await fetch(`/api/pets/${activePet.id}/records`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const json = await res.json();
    if (json.shareToken) {
      setVetShareUrl(`${window.location.origin}/card/${json.shareToken}`);
    }
    await loadPets();
  }

  async function askCompanion(e: React.FormEvent) {
    e.preventDefault();
    if (!aiQuestion.trim()) return;
    setAiLoading(true);
    const res = await fetch("/api/ai/companion", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: aiQuestion, petId: activePet?.id, lang })
    });
    const json = await res.json();
    setAiResponse(json);
    setAiLoading(false);
  }

  async function loadRecommendations() {
    const sizeCategory = !activePet ? "medium" : activePet.weightKg < 10 ? "small" : activePet.weightKg > 25 ? "large" : "medium";
    const res = await fetch("/api/recommendations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sizeCategory, climate: recClimate, activityLevel: recActivity })
    });
    if (res.ok) {
      setRecResult(await res.json());
    }
  }

  const timelineItems = activePet
    ? [
        ...activePet.records.map((r) => ({
          id: `rec-${r.id}`,
          date: r.recordedAt,
          kindLabel:
            r.recordType === "vaccine"
              ? bi(lang, "تطعيم", "Vaccine")
              : r.recordType === "medication"
                ? bi(lang, "وقاية/دواء", "Medication")
                : bi(lang, "زيارة", "Visit"),
          title: localizeKnownDogField(r.title, lang),
          meta: r.vetSignedBy ? localizeKnownDogField(r.vetSignedBy, lang) : bi(lang, "توثيق المالك", "Owner Entry")
        })),
        ...activePet.weights.map((w) => ({
          id: `w-${w.id}`,
          date: w.recordedAt,
          kindLabel: bi(lang, "وزن", "Weight"),
          title: bi(lang, `قياس وزن محدث: ${w.weightKg} كجم`, `Weight recorded: ${w.weightKg} kg`),
          meta: w.note ? localizeKnownDogField(w.note, lang) : bi(lang, `RER اليومي ≈ ${Math.round(70 * Math.pow(w.weightKg, 0.75))} سعرة`, `Daily RER ≈ ${Math.round(70 * Math.pow(w.weightKg, 0.75))} kcal`)
        }))
      ].sort((a, b) => (a.date < b.date ? 1 : -1))
    : [];

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950 text-white rounded-3xl p-6 border border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-black flex items-center gap-2">
              <Bot className="w-5 h-5 text-amber-400" />
              <span>{bi(lang, "AI Dog Companion — المساعد الشخصي المرتبط بالتوأم الرقمي", "AI Dog Companion — Context-Aware Assistant")}</span>
            </h2>
            <p className="text-xs text-slate-300">
              {activePet
                ? bi(
                    lang,
                    `السياق النشط: ${activePet.name} (${activePet.breedLabel} · ${activePet.weightKg} كجم)`,
                    `Active context: ${localizeKnownDogField(activePet.name, lang)} (${localizeKnownDogField(activePet.breedLabel, lang)} · ${activePet.weightKg} kg)`
                  )
                : bi(lang, "سجّل الدخول لربط المساعد بملف كلبك أو اسأل مباشرة.", "Sign in to link your dog's Digital Twin or ask directly.")}
            </p>
          </div>
          <span className="text-[10px] px-2.5 py-1 rounded-full bg-white/10 text-amber-200 font-bold">
            {bi(lang, "ضوابط سلامة بيطرية مفعّلة", "Veterinary Safety Guardrails Active")}
          </span>
        </div>

        <form onSubmit={askCompanion} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            aria-label={bi(lang, "استشارة المساعد الذكي", "Ask AI Companion")}
            value={aiQuestion}
            onChange={(e) => setAiQuestion(e.target.value)}
            placeholder={bi(lang, "اسأل عن كمية الأكل، تدريب النباح، أو العناية اليومية…", "Ask about daily meals, bark training, or routine care…")}
            className="flex-1 px-4 py-2.5 rounded-xl bg-white/10 border border-white/15 text-xs text-white placeholder:text-slate-400"
          />
          <button type="submit" disabled={aiLoading} className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shrink-0">
            {aiLoading ? bi(lang, "جارٍ التحليل…", "Analyzing…") : bi(lang, "استشارة المساعد", "Ask Companion")}
          </button>
        </form>

        {aiResponse && (
          <div className={`p-4 rounded-2xl text-xs space-y-2 border ${aiResponse.emergencyRedirect ? "bg-rose-950/60 border-rose-500" : "bg-white/10 border-white/10"}`}>
            <p className="leading-relaxed font-semibold">{aiResponse.answerAr}</p>
            <div className="text-[10px] text-amber-200">{aiResponse.confidenceNoteAr}</div>
            <div className="text-[10px] text-slate-300 pt-2 border-t border-white/10">{aiResponse.disclaimerAr}</div>
          </div>
        )}
      </div>

      {!user && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200 dark:border-slate-800 text-center space-y-3">
          <FileHeart className="w-10 h-10 text-amber-500 mx-auto" />
          <h3 className="text-lg font-black">{bi(lang, "التوأم الرقمي ومختبر السبب والنتيجة", "Dog Digital Twin & Closed-Loop Intelligence Lab")}</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {bi(
              lang,
              "سجّل الدخول أو أنشئ حساباً مجانياً لفتح السجل الصحي الموحد ومختبر التجارب الغذائية والسلوكية وبطاقة QR المشفرة.",
              "Sign in or create a free account to unlock your unified health record, food/behavior experiments lab, and QR identity card."
            )}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button onClick={onOpenAuth} className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold">
              {bi(lang, "تسجيل الدخول / إنشاء حساب مجاني", "Sign In / Free Registration")}
            </button>
          </div>
        </div>
      )}

      {user && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap gap-2">
              {pets.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setActivePetId(p.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border ${p.id === activePet?.id ? "bg-slate-900 text-white dark:bg-amber-500" : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700"}`}
                >
                  {localizeKnownDogField(p.name, lang)}
                </button>
              ))}
            </div>
            <button onClick={() => setNewPetOpen(!newPetOpen)} className="px-4 py-2 rounded-xl bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5">
              <Plus className="w-4 h-4" />
              <span>{bi(lang, "إضافة كلب جديد", "Add New Dog")}</span>
            </button>
          </div>

          {statusMsg && <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 text-xs font-bold">{statusMsg}</div>}

          {newPetOpen && (
            <form onSubmit={handleCreatePet} className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs">
              <input type="text" required minLength={2} aria-label={bi(lang, "اسم الكلب", "Dog Name")} placeholder={bi(lang, "اسم الكلب", "Dog Name")} value={name} onChange={(e) => setName(e.target.value)} className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <input type="text" required minLength={2} aria-label={bi(lang, "السلالة", "Breed")} placeholder={bi(lang, "السلالة", "Breed")} value={breedLabel} onChange={(e) => setBreedLabel(e.target.value)} className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <input type="date" required aria-label={bi(lang, "تاريخ الميلاد", "Date of birth")} value={dob} onChange={(e) => setDob(e.target.value)} className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <input type="number" step="0.1" min={0.5} max={110} required aria-label={bi(lang, "الوزن كجم", "Weight (kg)")} placeholder={bi(lang, "الوزن كجم", "Weight (kg)")} value={weightKg} onChange={(e) => setWeightKg(e.target.value)} className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <button type="submit" className="py-2.5 rounded-xl bg-amber-500 text-white font-bold">{bi(lang, "حفظ الملف", "Save Dog Profile")}</button>
            </form>
          )}

          {activePet && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 text-center space-y-4">
                <img src={activePet.avatarUrl} alt={localizeKnownDogField(activePet.name, lang)} width={96} height={96} decoding="async" className="w-24 h-24 rounded-full mx-auto object-cover border-4 border-amber-500" />
                <div>
                  <h3 className="text-xl font-black">{localizeKnownDogField(activePet.name, lang)}</h3>
                  <p className="text-xs text-amber-600 font-bold">{localizeKnownDogField(activePet.breedLabel, lang)} · {activePet.weightKg} {bi(lang, "كجم", "kg")}</p>
                </div>
                <div className="flex flex-col gap-2 text-xs">
                  <Link href={`/card/${activePet.qrPublicToken}`} className="py-2.5 px-4 rounded-xl bg-slate-900 dark:bg-amber-500 text-white font-bold flex items-center justify-center gap-2">
                    <QrCode className="w-4 h-4" />
                    <span>{bi(lang, "بطاقة الهوية العامة وPawprint QR", "Public ID Card & Pawprint QR")}</span>
                  </Link>
                  <button onClick={() => handlePetAction({ type: "vet_share_link", allowValidation: true })} className="py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 font-bold flex items-center justify-center gap-2">
                    <Share2 className="w-4 h-4" />
                    <span>{bi(lang, "تفويض طبي موقّت للتحقق (48 ساعة)", "Issue 48h Vet Validation Grant")}</span>
                  </button>
                  <button onClick={() => window.print()} className="no-print py-2 px-4 rounded-xl border border-slate-200 dark:border-slate-700 font-bold flex items-center justify-center gap-2">
                    <Printer className="w-4 h-4" />
                    <span>{bi(lang, "طباعة السجل", "Print Medical Record")}</span>
                  </button>
                </div>
                {vetShareUrl && (
                  <div className="p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/30 text-[11px] break-all font-jakarta text-sky-700 dark:text-sky-300">
                    <a href={vetShareUrl} className="underline">{vetShareUrl}</a>
                  </div>
                )}

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs">
                  <input type="text" aria-label={bi(lang, "آخر موقع شوهد فيه", "Last seen location")} placeholder={bi(lang, "آخر موقع شوهد فيه (عند الفقدان)", "Last seen location (if lost)")} value={lostLocation} onChange={(e) => setLostLocation(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                  <button
                    onClick={() => handlePetAction({ type: "toggle_lost", isLost: !activePet.isLost, lostLastSeen: lostLocation || "City Center" })}
                    className={`w-full py-2 rounded-xl font-bold flex items-center justify-center gap-1.5 ${activePet.isLost ? "bg-emerald-600 text-white" : "bg-rose-600 text-white"}`}
                  >
                    <AlertTriangle className="w-4 h-4" />
                    <span>{activePet.isLost ? bi(lang, "إلغاء بلاغ الفقدان (تم العثور عليه)", "Clear Lost Alert (Found)") : bi(lang, "تفعيل تنبيه كلب مفقود (Lost Alert)", "Activate Lost Dog Alert")}</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-2 space-y-5">
                <IntelligenceLabSection petId={activePet.id} petName={localizeKnownDogField(activePet.name, lang)} allPets={pets} lang={lang} />

                <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-base font-black flex items-center gap-2">
                      <Activity className="w-5 h-5 text-amber-500" />
                      <span>{bi(lang, "التوأم الرقمي للكلب (My Dog Digital Twin)", "My Dog Digital Twin Timeline")}</span>
                    </h4>
                    <div className="flex flex-wrap gap-2 text-[11px] font-bold">
                      <span className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300">
                        {bi(lang, "RER اليومي:", "Daily RER:")} {Math.round(70 * Math.pow(activePet.weightKg, 0.75))} kcal
                      </span>
                      <button
                        onClick={() => handlePetAction({ type: "walk", minutes: (activePet.walkMinutesToday ?? 0) + 15 })}
                        className="px-2.5 py-1 rounded-lg bg-sky-600 text-white hover:bg-sky-700"
                      >
                        {bi(lang, `+15 د نزهة (الحالي: ${activePet.walkMinutesToday ?? 0} د)`, `+15m Walk (${activePet.walkMinutesToday ?? 0}m)`)}
                      </button>
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300">
                        {bi(lang, `تدريب مكتمل: ${activePet.trainingCompletedCount ?? 0}`, `Training: ${activePet.trainingCompletedCount ?? 0} steps`)}
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="flex gap-2">
                      <input type="number" step="0.1" aria-label={bi(lang, "وزن جديد بالكيلوجرام", "New weight in kg")} placeholder={bi(lang, "وزن جديد كجم", "New weight kg")} value={newWeight} onChange={(e) => setNewWeight(e.target.value)} className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                      <button
                        onClick={() => { if (Number(newWeight) >= 0.5) { handlePetAction({ type: "weight", weightKg: Number(newWeight) }); setNewWeight(""); } }}
                        className="px-4 py-2 rounded-xl bg-amber-500 text-white font-bold"
                      >
                        {bi(lang, "تحديث الوزن", "Log Weight")}
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <input type="text" aria-label={bi(lang, "اسم التطعيم أو الدواء أو الزيارة", "Vaccine, medication, or visit")} placeholder={bi(lang, "تطعيم / دواء / زيارة…", "Vaccine / med / visit…")} value={medTitle} onChange={(e) => setMedTitle(e.target.value)} className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                      <button
                        onClick={() => { if (medTitle.trim().length >= 3) { handlePetAction({ type: "medical", recordType: "visit", title: medTitle }); setMedTitle(""); } }}
                        className="px-4 py-2 rounded-xl bg-sky-600 text-white font-bold"
                      >
                        {bi(lang, "توثيق", "Record")}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-2 pt-2">
                    <h5 className="text-xs font-black text-slate-400">{bi(lang, "الخط الزمني الموحّد للتوأم الرقمي", "Unified Chronological Digital Twin Log")}</h5>
                    {timelineItems.map((item) => (
                      <div key={item.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-between text-xs gap-2">
                        <div>
                          <span className="inline-block me-2 px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] font-black">{item.kindLabel}</span>
                          <strong className="inline">{item.title}</strong>
                          <span className="block text-[11px] text-slate-400 mt-0.5">{item.meta}</span>
                        </div>
                        <span className="font-jakarta text-slate-400 shrink-0">{item.date}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-black flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-emerald-500" />
                      <span>{bi(lang, "محرك التوصيات الأخلاقي المخصص", "Ethical Personalized Recommendations")}</span>
                    </h4>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                      <Shield className="w-3 h-3" /> {bi(lang, "جدار خصوصية طبي مفعّل", "Medical Privacy Firewall Active")}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2 items-center">
                    <select aria-label={bi(lang, "المناخ", "Climate")} value={recClimate} onChange={(e) => setRecClimate(e.target.value as typeof recClimate)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold">
                      <option value="hot">{bi(lang, "مناخ حار", "Hot Climate")}</option>
                      <option value="moderate">{bi(lang, "مناخ معتدل", "Moderate Climate")}</option>
                      <option value="cold">{bi(lang, "مناخ بارد", "Cold Climate")}</option>
                    </select>
                    <select aria-label={bi(lang, "مستوى النشاط", "Activity level")} value={recActivity} onChange={(e) => setRecActivity(e.target.value as typeof recActivity)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold">
                      <option value="low">{bi(lang, "نشاط منخفض", "Low Activity")}</option>
                      <option value="moderate">{bi(lang, "نشاط متوسط", "Moderate Activity")}</option>
                      <option value="high">{bi(lang, "نشاط رياضي عالٍ", "High Activity")}</option>
                    </select>
                    <button onClick={loadRecommendations} className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold">
                      {bi(lang, "توليد توصيات آمنة", "Generate Privacy-Safe Picks")}
                    </button>
                  </div>
                  {recResult && (
                    <div className="space-y-2 pt-2">
                      <p className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold">
                        {bi(lang, recResult.privacyNoticeAr, recResult.privacyNoticeEn || recResult.privacyNoticeAr)}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {recResult.recommendedProducts.map((rp) => (
                          <div key={rp.product.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-1">
                            <strong className="block">{bi(lang, rp.product.nameAr, rp.product.nameEn || rp.product.nameAr)}</strong>
                            <span className="text-[11px] text-slate-500 block">{bi(lang, rp.reasonAr, rp.reasonEn || rp.reasonAr)}</span>
                            <span className="text-[11px] font-black text-amber-600">{rp.product.price} SAR · {bi(lang, `تطابق ${rp.relevance}%`, `${rp.relevance}% fit`)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5">
                    <strong className="block font-black">{bi(lang, "حقوق البيانات والخصوصية (تصدير وحذف)", "Your Privacy & Data Control (Export & Delete)")}</strong>
                    <span className="text-[11px] text-slate-500">
                      {bi(lang, "يمكنك تحميل نسخة JSON من كل سجلاتك أو حذف حسابك نهائياً. يمكنك أيضاً إدارة الموافقة البحثية من تبويب Baseline.", "Download a full JSON copy of your records or permanently delete your account & pet records.")}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a href="/api/account/data" className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 text-white font-bold">
                      {bi(lang, "تصدير بياناتي (JSON)", "Export My Data")}
                    </a>
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = window.confirm(
                          bi(lang, "هل أنت متأكد من حذف حسابك وكل سجلات الكلاب نهائياً؟ لا يمكن التراجع.", "Permanently delete your account and all dog records? This cannot be undone.")
                        );
                        if (!ok) return;
                        const r = await fetch("/api/account/data", {
                          method: "DELETE",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ confirmPhrase: "DELETE" })
                        });
                        if (r.ok) window.location.href = "/";
                      }}
                      className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold"
                    >
                      {bi(lang, "حذف الحساب والبيانات", "Delete Account")}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
