"use client";

import { useEffect, useState } from "react";
import { FlaskConical, Utensils, Syringe, TrendingUp, Siren, ShieldAlert } from "lucide-react";
import { SYMPTOMS_LIST, FOOD_SAFETY_LIST } from "@/modules/clinical/foods";
import { bi, COUNTRY_PROFILES, type AppLang, type CountryCode } from "@/modules/i18n/localization";

export function ClinicHub({ lang, user, country = "GLOBAL" }: { lang: AppLang; user?: { id: string } | null; country?: CountryCode }) {
  const [subTab, setSubTab] = useState<"toxicity" | "triage" | "nutrition" | "vaccines" | "foods">("toxicity");
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [foodFilter, setFoodFilter] = useState<"all" | "toxic" | "safe" | "caution">("all");
  const [activePet, setActivePet] = useState<{ id: string; name: string; weightKg: number; dob: string } | null>(null);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);

  const [toxWeight, setToxWeight] = useState(10);
  const [toxGrams, setToxGrams] = useState(50);
  const [toxType, setToxType] = useState<"white" | "milk" | "dark55" | "dark75" | "baking" | "cocoa">("dark75");
  const [toxTime, setToxTime] = useState<"under1" | "1to4" | "over4" | "unknown">("under1");
  const [toxResult, setToxResult] = useState<{
    minMgPerKg: number;
    maxMgPerKg: number;
    severity: string;
    badgeAr: string;
    badgeEn: string;
    adviceAr: string;
    adviceEn: string;
    timeGuidanceAr: string;
    timeGuidanceEn: string;
    disclaimerAr: string;
    disclaimerEn: string;
    source: string;
    lastReviewedAt: string;
  } | null>(null);

  const [nutWeight, setNutWeight] = useState(15);
  const [activityFactor, setActivityFactor] = useState(1.6);
  const [kcalPer100g, setKcalPer100g] = useState(365);
  const [nutResult, setNutResult] = useState<{
    rer: number;
    mer: number;
    dailyGrams: number;
    perMealGrams: number;
    estimatedWaterMl: number;
    assumptionNoteAr: string;
    assumptionNoteEn: string;
  } | null>(null);
  const [pupWeeks, setPupWeeks] = useState(14);
  const [pupKg, setPupKg] = useState(7.5);
  const [pupSize, setPupSize] = useState<"small" | "medium" | "large" | "giant">("large");
  const [pupResult, setPupResult] = useState<{ minAdultKg: number; maxAdultKg: number; disclaimerAr: string; disclaimerEn: string } | null>(null);

  const [dob, setDob] = useState("2026-09-20");
  const [lifestyle, setLifestyle] = useState<"standard" | "high_exposure">("high_exposure");
  const [vaccines, setVaccines] = useState<{
    milestones: Array<{ weeks: number; dueDateIso: string; core: boolean; titleAr: string; titleEn: string; detailsAr: string; detailsEn: string }>;
    source: string;
    sourceUrl?: string;
    lastReviewedAt?: string;
    disclaimerAr: string;
    disclaimerEn: string;
  } | null>(null);
  const [riskYoungPuppy, setRiskYoungPuppy] = useState(false);
  const [riskDehydration, setRiskDehydration] = useState(false);
  const [riskBreathingOrPain, setRiskBreathingOrPain] = useState(false);

  useEffect(() => {
    fetch("/api/clinical/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "chocolate_toxicity", payload: { weightKg: toxWeight, grams: toxGrams, chocolateType: toxType, timeWindow: toxTime } })
    })
      .then((r) => r.json())
      .then((d) => setToxResult(d.result || null));
  }, [toxWeight, toxGrams, toxType, toxTime]);

  useEffect(() => {
    fetch("/api/clinical/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "nutrition", payload: { weightKg: nutWeight, activityFactor, kcalPer100g, mealsPerDay: 2 } })
    })
      .then((r) => r.json())
      .then((d) => setNutResult(d.result || null));
  }, [nutWeight, activityFactor, kcalPer100g]);

  useEffect(() => {
    fetch("/api/clinical/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "puppy_weight", payload: { ageWeeks: pupWeeks, currentWeightKg: pupKg, sizeCategory: pupSize } })
    })
      .then((r) => r.json())
      .then((d) => setPupResult(d.result || null));
  }, [pupWeeks, pupKg, pupSize]);

  useEffect(() => {
    fetch("/api/clinical/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "aaha_vaccines", payload: { dobIso: dob, lifestyle } })
    })
      .then((r) => r.json())
      .then((d) => setVaccines(d.result || null));
  }, [dob, lifestyle]);

  useEffect(() => {
    fetch("/api/pets")
      .then((r) => r.json())
      .then((d) => {
        if (d.pets?.[0]) setActivePet(d.pets[0]);
      })
      .catch(() => {});
  }, [user]);

  return (
    <div className="space-y-6">
      {activePet && (
        <div className="p-3.5 rounded-2xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span>
            {bi(lang, "مزامنة متاحة مع ملف كلبك النشط:", "Sync with active dog:")} <strong>{activePet.name}</strong> ({activePet.weightKg} {bi(lang, "كجم", "kg")} · {bi(lang, "ميلاد", "DOB")} {activePet.dob})
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                setToxWeight(activePet.weightKg);
                setNutWeight(activePet.weightKg);
                setDob(activePet.dob);
                setSyncMsg(
                  bi(
                    lang,
                    `تمت مزامنة الوزن (${activePet.weightKg} كجم) وتاريخ الميلاد (${activePet.dob}) مع أدوات العيادة.`,
                    `Synced weight (${activePet.weightKg} kg) and DOB (${activePet.dob}) across clinical calculators.`
                  )
                );
              }}
              className="px-3 py-1.5 rounded-xl bg-sky-600 text-white font-bold"
            >
              {bi(lang, `تعبئة بيانات ${activePet.name} تلقائياً`, `Auto-fill ${activePet.name}`)}
            </button>
            {nutResult && (
              <button
                onClick={async () => {
                  const res = await fetch("/api/intelligence/evidence", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      petId: activePet.id,
                      domain: "nutrition",
                      summaryAr: `تقييم احتياج WSAVA: ${nutResult.mer} سعرة/يوم (${nutResult.dailyGrams} جم طعام + ${nutResult.estimatedWaterMl} مل ماء)`
                    })
                  });
                  if (res.ok) setSyncMsg(bi(lang, "تم حفظ نتيجة التغذية في شبكة أدلة التوأم الرقمي.", "Saved WSAVA nutrition result into Digital Twin Evidence Graph."));
                }}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold"
              >
                {bi(lang, "حفظ التغذية في التوأم الرقمي", "Save Nutrition to Digital Twin")}
              </button>
            )}
          </div>
        </div>
      )}
      {syncMsg && <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 text-xs font-bold">{syncMsg}</div>}

      <div className="flex flex-wrap gap-2">
        <button onClick={() => setSubTab("toxicity")} className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-2 ${subTab === "toxicity" ? "bg-amber-500 text-white border-amber-500" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"}`}>
          <FlaskConical className="w-4 h-4" />
          <span>{bi(lang, "حاسبة سمّية الشوكولاتة (Merck)", "Chocolate Toxicity (Merck)")}</span>
        </button>
        <button onClick={() => setSubTab("nutrition")} className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-2 ${subTab === "nutrition" ? "bg-amber-500 text-white border-amber-500" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"}`}>
          <Utensils className="w-4 h-4" />
          <span>{bi(lang, "التغذية (WSAVA) ومتنبئ الجرو", "WSAVA Nutrition & Puppy")}</span>
        </button>
        <button onClick={() => setSubTab("vaccines")} className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-2 ${subTab === "vaccines" ? "bg-amber-500 text-white border-amber-500" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"}`}>
          <Syringe className="w-4 h-4" />
          <span>{bi(lang, "جدول التطعيمات (AAHA 2024)", "Vaccines (AAHA 2024)")}</span>
        </button>
        <button onClick={() => setSubTab("triage")} className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-2 ${subTab === "triage" ? "bg-amber-500 text-white border-amber-500" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"}`}>
          <Siren className="w-4 h-4" />
          <span>{bi(lang, "فاحص الأعراض الطارئة", "Symptom Triage")}</span>
        </button>
        <button onClick={() => setSubTab("foods")} className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-2 ${subTab === "foods" ? "bg-amber-500 text-white border-amber-500" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"}`}>
          <ShieldAlert className="w-4 h-4" />
          <span>{bi(lang, "الأطعمة الآمنة والسامة", "Toxic & Safe Foods")}</span>
        </button>
      </div>

      {subTab === "toxicity" && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4 text-xs">
            <h2 className="text-xl font-black">{bi(lang, "حاسبة الجرعة التقديرية للشوكولاتة (Merck Veterinary Manual)", "Chocolate Dose Estimator (Merck Veterinary Manual)")}</h2>
            <div>
              <label htmlFor="tox-weight" className="flex justify-between font-bold mb-1"><span>{bi(lang, "وزن الكلب:", "Dog Weight:")}</span><span className="text-amber-600 tabular-nums">{toxWeight} {bi(lang, "كجم", "kg")}</span></label>
              <input id="tox-weight" type="range" min={1} max={60} step={0.5} value={toxWeight} onChange={(e) => setToxWeight(Number(e.target.value))} className="w-full accent-amber-500" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="tox-type" className="block font-bold mb-1">{bi(lang, "نسبة الكاكاو والنوع:", "Chocolate Type:")}</label>
                <select id="tox-type" value={toxType} onChange={(e) => setToxType(e.target.value as never)} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold">
                  <option value="white">{bi(lang, "شوكولاتة بيضاء", "White Chocolate")}</option>
                  <option value="milk">{bi(lang, "شوكولاتة بالحليب", "Milk Chocolate")}</option>
                  <option value="dark55">{bi(lang, "داكنة 50%-60%", "Semi-Sweet / Dark (50-60%)")}</option>
                  <option value="dark75">{bi(lang, "داكنة عالية الكاكاو 70%-85%", "Dark Chocolate (70-85%)")}</option>
                  <option value="baking">{bi(lang, "خام للخبز غير محلاة", "Unsweetened Baking")}</option>
                  <option value="cocoa">{bi(lang, "بودرة كاكاو جافة", "Dry Cocoa Powder")}</option>
                </select>
              </div>
              <div>
                <label htmlFor="tox-time" className="block font-bold mb-1">{bi(lang, "الزمن منذ الابتلاع:", "Time Since Ingestion:")}</label>
                <select id="tox-time" value={toxTime} onChange={(e) => setToxTime(e.target.value as never)} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold">
                  <option value="under1">{bi(lang, "< 1 ساعة", "< 1 hour")}</option>
                  <option value="1to4">{bi(lang, "1 - 4 ساعات", "1 - 4 hours")}</option>
                  <option value="over4">{bi(lang, "> 4 ساعات", "> 4 hours")}</option>
                  <option value="unknown">{bi(lang, "غير معروف", "Unknown")}</option>
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="tox-grams" className="flex justify-between font-bold mb-1"><span>{bi(lang, "الكمية (جرام):", "Amount (grams):")}</span><span className="text-rose-600 tabular-nums">{toxGrams} {bi(lang, "جرام", "g")}</span></label>
              <input id="tox-grams" type="range" min={5} max={400} step={5} value={toxGrams} onChange={(e) => setToxGrams(Number(e.target.value))} className="w-full accent-rose-500" />
            </div>
          </div>

          {toxResult && (
            <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-3">
              <span className="inline-block px-3 py-1 rounded-full bg-rose-600 text-white text-xs font-black">{bi(lang, toxResult.badgeAr, toxResult.badgeEn)}</span>
              <div className="text-3xl font-black">{toxResult.minMgPerKg} - {toxResult.maxMgPerKg} <span className="text-sm font-bold">mg/kg</span></div>
              <p className="text-xs leading-relaxed font-semibold">{bi(lang, toxResult.adviceAr, toxResult.adviceEn)}</p>
              <p className="text-[11px] p-2.5 rounded-xl bg-amber-50 dark:bg-slate-900 font-bold">{bi(lang, toxResult.timeGuidanceAr, toxResult.timeGuidanceEn)}</p>
              <p className="text-[10px] text-slate-500">{bi(lang, toxResult.disclaimerAr, toxResult.disclaimerEn)} · {bi(lang, "المصدر:", "Source:")} {toxResult.source} ({toxResult.lastReviewedAt})</p>
            </div>
          )}
        </div>
      )}

      {subTab === "nutrition" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 space-y-4 text-xs">
            <h3 className="text-lg font-black">{bi(lang, "حاسبة التغذية السريرية (WSAVA)", "WSAVA Clinical Nutrition Calculator")}</h3>
            <div>
              <label htmlFor="nut-weight" className="flex justify-between font-bold mb-1"><span>{bi(lang, "الوزن:", "Weight:")}</span><span className="text-amber-600 tabular-nums">{nutWeight} {bi(lang, "كجم", "kg")}</span></label>
              <input id="nut-weight" type="range" min={1} max={70} step={0.5} value={nutWeight} onChange={(e) => setNutWeight(Number(e.target.value))} className="w-full accent-amber-500" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select aria-label={bi(lang, "معامل النشاط اليومي", "Daily activity multiplier")} value={activityFactor} onChange={(e) => setActivityFactor(Number(e.target.value))} className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold">
                <option value={1.4}>{bi(lang, "منزلي قليل الحركة (1.4)", "Neutered / Low (1.4)")}</option>
                <option value={1.6}>{bi(lang, "بالغ معتدل (1.6)", "Moderate Adult (1.6)")}</option>
                <option value={2.0}>{bi(lang, "رياضي / نشط جداً (2.0)", "Active / Working (2.0)")}</option>
                <option value={2.5}>{bi(lang, "جرو قيد النمو (2.5)", "Growing Puppy (2.5)")}</option>
              </select>
              <input aria-label={bi(lang, "السعرات لكل 100 جرام", "Kcal per 100g")} type="number" min={100} max={550} value={kcalPer100g} onChange={(e) => setKcalPer100g(Number(e.target.value))} className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold" />
            </div>
            {nutResult && (
              <div className="grid grid-cols-3 gap-2 pt-2 text-center tabular-nums">
                <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30"><span className="text-slate-500 block">{bi(lang, "السعرات MER", "Daily MER")}</span><strong className="text-lg font-black text-amber-600">{nutResult.mer}</strong></div>
                <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30"><span className="text-slate-500 block">{bi(lang, "الدراي فود/يوم", "Dry Food/Day")}</span><strong className="text-lg font-black text-emerald-600">{nutResult.dailyGrams}g</strong></div>
                <div className="p-3 rounded-2xl bg-sky-50 dark:bg-sky-950/30"><span className="text-slate-500 block">{bi(lang, "ماء مقترح", "Water Target")}</span><strong className="text-lg font-black text-sky-600">{nutResult.estimatedWaterMl}ml</strong></div>
              </div>
            )}
            {nutResult && <p className="text-[10px] text-slate-400">{bi(lang, nutResult.assumptionNoteAr, nutResult.assumptionNoteEn)}</p>}
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 space-y-4 text-xs">
            <h3 className="text-lg font-black flex items-center gap-2"><TrendingUp className="w-5 h-5 text-amber-500" aria-hidden="true" /><span>{bi(lang, "متنبئ الوزن عند البلوغ للجراء", "Puppy Adult Weight Predictor")}</span></h3>
            <div className="grid grid-cols-3 gap-2">
              <input aria-label={bi(lang, "العمر بالأسابيع", "Puppy age in weeks")} type="number" min={6} max={50} value={pupWeeks} onChange={(e) => setPupWeeks(Number(e.target.value))} placeholder={bi(lang, "العمر بالأسابيع", "Age (weeks)")} className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold" />
              <input aria-label={bi(lang, "الوزن الحالي بالكيلوجرام", "Current puppy weight in kg")} type="number" min={0.3} max={50} step={0.1} value={pupKg} onChange={(e) => setPupKg(Number(e.target.value))} placeholder={bi(lang, "الوزن الحالي", "Current kg")} className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold" />
              <select aria-label={bi(lang, "فئة حجم السلالة", "Breed size category")} value={pupSize} onChange={(e) => setPupSize(e.target.value as never)} className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold">
                <option value="small">{bi(lang, "صغير", "Small")}</option>
                <option value="medium">{bi(lang, "متوسط", "Medium")}</option>
                <option value="large">{bi(lang, "كبير", "Large")}</option>
                <option value="giant">{bi(lang, "عملاق", "Giant")}</option>
              </select>
            </div>
            {pupResult && (
              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800 text-center space-y-1">
                <span className="text-slate-500 block">{bi(lang, "النطاق التقديري عند البلوغ:", "Estimated Adult Range:")}</span>
                <strong className="text-2xl font-black text-amber-600">{pupResult.minAdultKg} - {pupResult.maxAdultKg} {bi(lang, "كجم", "kg")}</strong>
                <p className="text-[10px] text-slate-400">{bi(lang, pupResult.disclaimerAr, pupResult.disclaimerEn)}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === "vaccines" && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1 max-w-2xl">
              <h2 className="text-lg font-black">{bi(lang, "مفكرة التطعيمات الإرشادية (AAHA)", "AAHA Vaccination Schedule Reference")}</h2>
              {vaccines && (
                <>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{bi(lang, vaccines.disclaimerAr, vaccines.disclaimerEn)}</p>
                  <p className="text-[11px] text-slate-500">
                    {bi(lang, "المصدر:", "Source:")}{" "}
                    <a
                      href={vaccines.sourceUrl || "https://www.aaha.org/resources/2022-aaha-canine-vaccination-guidelines/recommendations-for-core-and-noncore-vaccines/"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-amber-600 font-bold underline"
                    >
                      {vaccines.source}
                    </a>{" "}
                    · {bi(lang, "آخر مراجعة:", "Reviewed:")} {vaccines.lastReviewedAt || "2026-11-30"}
                  </p>
                </>
              )}
            </div>
            <div className="flex gap-3 text-xs">
              <input aria-label={bi(lang, "تاريخ ميلاد الكلب", "Dog birth date")} type="date" value={dob} onChange={(e) => setDob(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold" />
              <select aria-label={bi(lang, "نمط التعرض", "Lifestyle exposure level")} value={lifestyle} onChange={(e) => setLifestyle(e.target.value as never)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold">
                <option value="standard">{bi(lang, "منزلي قياسي", "Standard Indoor")}</option>
                <option value="high_exposure">{bi(lang, "حدائق وفندقة ومخالطة", "High Exposure / Social")}</option>
              </select>
            </div>
          </div>
          <div className="space-y-2.5">
            {vaccines?.milestones.map((m) => (
              <div key={m.weeks} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div>
                  <span className="text-amber-600 font-bold">{bi(lang, `الأسبوع ${m.weeks}`, `Week ${m.weeks}`)} · {m.dueDateIso}</span>
                  <h4 className="font-black text-sm mt-0.5">{bi(lang, m.titleAr, m.titleEn)}</h4>
                  <p className="text-slate-500">{bi(lang, m.detailsAr, m.detailsEn)}</p>
                </div>
                <span className={`px-2.5 py-1 rounded-full font-bold shrink-0 ${m.core ? "bg-amber-100 text-amber-800" : "bg-sky-100 text-sky-800"}`}>
                  {m.core ? bi(lang, "أساسي (Core)", "Core") : bi(lang, "نمط حياة", "Lifestyle")}
                </span>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-2xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900 space-y-2 text-xs">
            <h3 className="font-black text-sky-900 dark:text-sky-200">
              {bi(lang, "متطلبات السفر والتطعيمات الحدودية (تُراجع حسب البلد والمسار والناقل)", "Border Travel & Tapeworm Guidance (Verify Country, Route & Carrier)")}
            </h3>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
              <strong>{lang === "en" ? COUNTRY_PROFILES[country].nameEn : COUNTRY_PROFILES[country].nameAr}:</strong>{" "}
              {lang === "en" ? COUNTRY_PROFILES[country].rabiesRuleEn : COUNTRY_PROFILES[country].rabiesRuleAr}{" "}
              <a
                href={COUNTRY_PROFILES[country].travelSourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-bold text-sky-700 dark:text-sky-300"
              >
                {COUNTRY_PROFILES[country].travelSourceTitle} ({COUNTRY_PROFILES[country].travelLastReviewedAt})
              </a>
            </p>
            {country !== "UK" && (
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                <strong>{bi(lang, "مثال السفر إلى المملكة المتحدة (GOV.UK):", "UK Travel Reference (GOV.UK):")}</strong>{" "}
                {lang === "en" ? COUNTRY_PROFILES.UK.rabiesRuleEn : COUNTRY_PROFILES.UK.rabiesRuleAr}{" "}
                <a
                  href={COUNTRY_PROFILES.UK.travelSourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-bold text-sky-700 dark:text-sky-300"
                >
                  {COUNTRY_PROFILES.UK.travelSourceTitle} ({COUNTRY_PROFILES.UK.travelLastReviewedAt})
                </a>
              </p>
            )}
          </div>
        </div>
      )}

      {subTab === "triage" && (() => {
        const chosen = SYMPTOMS_LIST.filter((s) => selectedSymptoms.includes(s.id));
        const hasRiskFactor = riskYoungPuppy || riskDehydration || riskBreathingOrPain;
        const hasEm = chosen.some((c) => c.severity === "emergency") || riskBreathingOrPain || (hasRiskFactor && chosen.length > 0);
        const hasUrg = chosen.some((c) => c.severity === "urgent") || hasRiskFactor;
        return (
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-200">
              <strong className="block font-black">
                {bi(lang, "تنبيه هام: هذه الأداة إرشادية أولية فقط وليست أداة تشخيصية", "Educational Triage Guide Only — NOT a Veterinary Diagnosis")}
              </strong>
              <span>
                {bi(
                  lang,
                  "عند وجود صغر العمر، أو علامات جفاف، أو صعوبة تنفس، أو ألم حاد، لا تنتظر وتوجّه فوراً للطبيب البيطري.",
                  "If the dog is a young puppy, dehydrated, having breathing difficulty, or in acute pain, do NOT wait — seek emergency veterinary care immediately."
                )}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900 grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
              <label className="flex items-center gap-2 font-bold cursor-pointer">
                <input type="checkbox" checked={riskYoungPuppy} onChange={(e) => setRiskYoungPuppy(e.target.checked)} className="accent-rose-600" />
                <span>{bi(lang, "عمر صغير (<6 أشهر) / سلالة قزمية أو مسنّ", "Young puppy (<6 mo) / toy or senior")}</span>
              </label>
              <label className="flex items-center gap-2 font-bold cursor-pointer">
                <input type="checkbox" checked={riskDehydration} onChange={(e) => setRiskDehydration(e.target.checked)} className="accent-rose-600" />
                <span>{bi(lang, "جفاف / لثة شاحبة أو جافة / رفض شرب الماء", "Dehydration / pale dry gums / refuses water")}</span>
              </label>
              <label className="flex items-center gap-2 font-bold cursor-pointer">
                <input type="checkbox" checked={riskBreathingOrPain} onChange={(e) => setRiskBreathingOrPain(e.target.checked)} className="accent-rose-600" />
                <span>{bi(lang, "صعوبة تنفس / ألم حاد / انهيار", "Breathing trouble / severe pain / collapse")}</span>
              </label>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                {SYMPTOMS_LIST.map((sym) => {
                  const checked = selectedSymptoms.includes(sym.id);
                  return (
                    <label key={sym.id} className={`flex items-start gap-2.5 p-3 rounded-2xl border cursor-pointer ${checked ? "border-amber-500 bg-amber-50/70 dark:bg-amber-950/20" : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"}`}>
                      <input type="checkbox" checked={checked} onChange={() => setSelectedSymptoms((prev) => checked ? prev.filter((x) => x !== sym.id) : [...prev, sym.id])} className="mt-0.5 accent-amber-500" />
                      <div>
                        <span className="text-[10px] text-slate-400 block">{bi(lang, sym.systemAr, sym.systemEn)}</span>
                        <span className="font-bold">{bi(lang, sym.labelAr, sym.labelEn)}</span>
                      </div>
                    </label>
                  );
                })}
              </div>
              <div className="p-5 rounded-3xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-3 text-xs">
                <span className={`inline-block px-3 py-1 rounded-xl font-black ${hasEm ? "bg-rose-600 text-white" : hasUrg ? "bg-amber-500 text-white" : "bg-emerald-600 text-white"}`}>
                  {chosen.length === 0 && !hasRiskFactor
                    ? bi(lang, "حدد الأعراض أو عوامل الخطورة", "Select Symptoms or Risk Factors")
                    : hasEm
                      ? bi(lang, "توجيه طارئ: راجع طبيباً بيطرياً فوراً — لا تنتظر", "EMERGENCY: Seek Veterinary Care Immediately — Do NOT Wait")
                      : hasUrg
                        ? bi(lang, "تقييم بيطري عاجل اليوم (وإذا ساءت الحالة توجه فوراً للطوارئ)", "Prompt Vet Evaluation Today (Go to ER immediately if worsening)")
                        : bi(lang, "مراقبة حذرة واستشارة بيطرية عند استمرار الأعراض", "Careful Observation & Vet Consult if Persistent")}
                </span>
                {hasRiskFactor && (
                  <p className="p-2.5 rounded-xl bg-rose-100 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 font-bold">
                    {bi(
                      lang,
                      "تم رصد عامل خطورة (عمر صغير / جفاف / صعوبة تنفس): يُمنع الانتظار ويجب التقييم البيطري المباشر فوراً.",
                      "High-risk factor selected (young age / dehydration / breathing trouble): do not delay — immediate veterinary evaluation is advised."
                    )}
                  </p>
                )}
                {chosen.map((c) => (
                  <div key={c.id} className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                    <strong className="block">{bi(lang, c.labelAr, c.labelEn)}</strong>
                    <span className="text-slate-500">{bi(lang, c.noteAr, c.noteEn)}</span>
                  </div>
                ))}
                <p className="text-[11px] text-rose-600 font-bold">
                  {bi(lang, "ممنوع إعطاء أي دواء بشري للكلب. هذه القائمة إرشادية وليست تشخيصاً طبياً.", "Never give human medications. Guidance only — not a medical diagnosis.")}
                </p>
              </div>
            </div>
          </div>
        );
      })()}

      {subTab === "foods" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2 text-xs font-bold">
            {(["all", "toxic", "safe", "caution"] as const).map((f) => (
              <button key={f} onClick={() => setFoodFilter(f)} className={`px-4 py-2 rounded-xl border ${foodFilter === f ? "bg-amber-500 text-white border-amber-500" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"}`}>
                {f === "all" ? bi(lang, "الكل", "All") : f === "toxic" ? bi(lang, "سام وممنوع", "Toxic") : f === "safe" ? bi(lang, "آمن", "Safe") : bi(lang, "بحذر", "Caution")}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            {FOOD_SAFETY_LIST.filter((x) => foodFilter === "all" || x.status === foodFilter).map((food) => (
              <div key={food.nameEn} className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex justify-between items-center">
                  <strong className="text-sm">{bi(lang, food.nameAr, food.nameEn)}</strong>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${food.status === "toxic" ? "bg-rose-100 text-rose-700" : food.status === "safe" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-800"}`}>
                    {food.status === "toxic" ? bi(lang, "سام", "Toxic") : food.status === "safe" ? bi(lang, "آمن", "Safe") : bi(lang, "بحذر", "Caution")}
                  </span>
                </div>
                <p className="text-slate-500 leading-relaxed">{bi(lang, food.descAr, food.descEn)}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
