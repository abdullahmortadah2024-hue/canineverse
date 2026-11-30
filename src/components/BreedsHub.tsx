"use client";

import { useEffect, useRef, useState } from "react";
import { Compass, Sparkles, GitCompare, Search, ShieldCheck, X } from "lucide-react";
import { bi, type AppLang } from "@/modules/i18n/localization";

interface BreedRow {
  id: string;
  apiSlug?: string;
  nameAr: string;
  nameEn: string;
  groupCode: string;
  groupAr: string;
  recognitionStatus: "official_akc_fci" | "regional_heritage" | "hybrid_designer";
  isMiddleEastHeritage?: boolean;
  size: "small" | "medium" | "large";
  originAr: string;
  originEn: string;
  lifespan: string;
  weightRange: string;
  exerciseMin: number;
  groomingHrs: number;
  costTier: string;
  descriptionAr: string;
  descriptionEn: string;
  historyAr: string;
  careTipAr: string;
  healthTestsAr: string;
  sources: string[];
  officialLinks?: Array<{ label: string; url: string }>;
  imageSourceUrl?: string;
  imageLicense?: string;
  imageAttribution?: string;
  lastReviewedAt: string;
  ratings: { energy: number; train: number; family: number; guard: number; shedding: number; apartment: number; heatTolerance: number };
  compatible: { kids: boolean; dogs: boolean; cats: boolean; firstTime: boolean };
  imageUrl: string;
}

export function BreedsHub({ lang }: { lang: AppLang }) {
  const [breeds, setBreeds] = useState<BreedRow[]>([]);
  const [subTab, setSubTab] = useState<"explore" | "wizard" | "compare">("explore");
  const [query, setQuery] = useState("");
  const [recognitionFilter, setRecognitionFilter] = useState("all");
  const [selected, setSelected] = useState<BreedRow | null>(null);
  const closeModalBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!selected) return;
    closeModalBtnRef.current?.focus();
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setSelected(null);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selected]);

  const [space, setSpace] = useState<"apartment" | "house" | "yard">("apartment");
  const [climate, setClimate] = useState<"hot" | "moderate" | "cold">("hot");
  const [exerciseMinutes, setExerciseMinutes] = useState(60);
  const [firstTime, setFirstTime] = useState(true);
  const [kids, setKids] = useState(true);
  const [lowShedding, setLowShedding] = useState(false);
  const [guardPriority, setGuardPriority] = useState(false);
  const [matches, setMatches] = useState<Array<{ breed: BreedRow; matchPct: number; explanationAr: string; explanationEn?: string }>>([]);

  const [compA, setCompA] = useState("saluki");
  const [compB, setCompB] = useState("german-shepherd");

  useEffect(() => {
    fetch("/api/breeds")
      .then((r) => r.json())
      .then((d) => {
        setBreeds(d.breeds || []);
      });
  }, []);

  useEffect(() => {
    fetch("/api/breeds", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ space, climate, exerciseMinutes, firstTime, kids, lowShedding, guardPriority })
    })
      .then((r) => r.json())
      .then((d) => setMatches(d.matches || []));
  }, [space, climate, exerciseMinutes, firstTime, kids, lowShedding, guardPriority]);

  const filtered = breeds.filter((b) => {
    const q = query.trim().toLowerCase();
    const matchQ =
      !q || b.nameAr.toLowerCase().includes(q) || b.nameEn.toLowerCase().includes(q) || b.healthTestsAr.toLowerCase().includes(q);
    const matchRec =
      recognitionFilter === "all" ||
      (recognitionFilter === "middle_east_heritage" ? Boolean(b.isMiddleEastHeritage) : b.recognitionStatus === recognitionFilter);
    return matchQ && matchRec;
  });

  const breedA = breeds.find((b) => b.id === compA) || breeds[0];
  const breedB = breeds.find((b) => b.id === compB) || breeds[1] || breeds[0];

  function recognitionBadge(b: BreedRow) {
    if (b.recognitionStatus === "hybrid_designer") return bi(lang, "هجين / غير مدرج رسمياً", "Hybrid / Crossbreed");
    if (b.isMiddleEastHeritage) return bi(lang, "معترف بها (FCI/AKC) · تراث إقليمي", "Official FCI/AKC · Regional Heritage");
    return bi(lang, "معترف بها رسمياً (AKC/FCI)", "Official AKC / FCI");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSubTab("explore")}
          className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-2 ${
            subTab === "explore" ? "bg-amber-500 text-white border-amber-500" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"
          }`}
        >
          <Compass className="w-4 h-4" />
          <span>{bi(lang, "قاعدة بيانات السلالات الموثقة", "Verified Breeds Registry")}</span>
        </button>
        <button
          onClick={() => setSubTab("wizard")}
          className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-2 ${
            subTab === "wizard" ? "bg-amber-500 text-white border-amber-500" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>{bi(lang, "مستشار اختيار السلالة (مع التفسير)", "Smart Breed Finder (Explained)")}</span>
        </button>
        <button
          onClick={() => setSubTab("compare")}
          className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-2 ${
            subTab === "compare" ? "bg-amber-500 text-white border-amber-500" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"
          }`}
        >
          <GitCompare className="w-4 h-4" />
          <span>{bi(lang, "المقارنة الرادارية (Radar SVG)", "Radar Comparison")}</span>
        </button>
      </div>

      {subTab === "explore" && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <label htmlFor="breed-search-input" className="sr-only">
                {bi(lang, "ابحث في السلالات", "Search dog breeds")}
              </label>
              <Search className="w-4 h-4 absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="breed-search-input"
                type="search"
                autoComplete="off"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={bi(lang, "ابحث بالاسم أو الفحوص الوراثية…", "Search breed name or genetic screening…")}
                className="w-full ps-10 pe-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>
            <select
              value={recognitionFilter}
              onChange={(e) => setRecognitionFilter(e.target.value)}
              aria-label={bi(lang, "تصفية حسب التصنيف الرسمي", "Filter by official classification")}
              className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
            >
              <option value="all">{bi(lang, "كل التصنيفات", "All Classifications")}</option>
              <option value="official_akc_fci">{bi(lang, "معترف بها رسمياً (AKC/FCI)", "Official AKC/FCI")}</option>
              <option value="middle_east_heritage">{bi(lang, "سلالات عربية وإقليمية (معترف بها دولياً)", "Middle East Heritage (Official FCI/AKC)")}</option>
              <option value="hybrid_designer">{bi(lang, "هجين / مكس", "Hybrid / Crossbreed")}</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filtered.map((b, idx) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setSelected(b)}
                className="text-start cursor-pointer bg-white dark:bg-slate-900 rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm hover:-translate-y-1 hover:shadow-md transition-[transform,box-shadow] flex flex-col w-full"
              >
                <div className="relative h-44 w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <img
                    src={b.imageUrl}
                    alt={bi(lang, b.nameAr, b.nameEn)}
                    width={400}
                    height={176}
                    loading={idx < 4 ? "eager" : "lazy"}
                    fetchPriority={idx < 4 ? "high" : "auto"}
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  <span className="absolute top-3 end-3 px-2 py-0.5 rounded-md bg-white/95 text-slate-900 text-[10px] font-bold">
                    {recognitionBadge(b)}
                  </span>
                  <div className="absolute bottom-3 start-3 text-white">
                    <h3 className="text-sm font-black">{bi(lang, b.nameAr, b.nameEn)}</h3>
                    <p className="text-[10px] text-amber-200">{bi(lang, b.groupAr, b.groupCode.toUpperCase())}</p>
                  </div>
                </div>
                <div className="p-4 flex-1 w-full flex flex-col justify-between text-xs space-y-3">
                  <p className="text-slate-600 dark:text-slate-300 line-clamp-2">{bi(lang, b.descriptionAr, b.descriptionEn)}</p>
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                    <span>{bi(lang, `تمرين ${b.exerciseMin}د/يوم`, `${b.exerciseMin} min/day`)}</span>
                    <span className="text-amber-600 dark:text-amber-400 font-bold">{bi(lang, `تحمل الحر: ${b.ratings.heatTolerance}/10`, `Heat Tol: ${b.ratings.heatTolerance}/10`)}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {subTab === "wizard" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 space-y-4 text-xs">
            <h3 className="text-base font-black">{bi(lang, "معايير الاختيار", "Lifestyle Criteria")}</h3>
            <div>
              <label htmlFor="wiz-space" className="block font-bold mb-1">{bi(lang, "السكن:", "Home Type:")}</label>
              <select id="wiz-space" value={space} onChange={(e) => setSpace(e.target.value as never)} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold">
                <option value="apartment">{bi(lang, "شقة سكنية", "Apartment")}</option>
                <option value="house">{bi(lang, "منزل متوسط", "Mid-size House")}</option>
                <option value="yard">{bi(lang, "فيلا بحديقة", "House with Fenced Yard")}</option>
              </select>
            </div>
            <div>
              <label htmlFor="wiz-climate" className="block font-bold mb-1">{bi(lang, "المناخ:", "Climate:")}</label>
              <select id="wiz-climate" value={climate} onChange={(e) => setClimate(e.target.value as never)} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold">
                <option value="hot">{bi(lang, "حار (الخليج واليمن ومصر)", "Hot Climate")}</option>
                <option value="moderate">{bi(lang, "معتدل", "Moderate")}</option>
                <option value="cold">{bi(lang, "بارد", "Cold")}</option>
              </select>
            </div>
            <div>
              <label htmlFor="wiz-exercise" className="flex justify-between font-bold mb-1">
                <span>{bi(lang, "التمرين اليومي:", "Daily Exercise:")}</span>
                <span className="text-amber-600 tabular-nums">{exerciseMinutes} {bi(lang, "دقيقة", "min")}</span>
              </label>
              <input id="wiz-exercise" type="range" min={20} max={120} step={10} value={exerciseMinutes} onChange={(e) => setExerciseMinutes(Number(e.target.value))} className="w-full accent-amber-500" />
            </div>
            <label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={firstTime} onChange={(e) => setFirstTime(e.target.checked)} className="accent-amber-500" /> {bi(lang, "مربي مبتدئ", "First-time owner")}</label>
            <label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={kids} onChange={(e) => setKids(e.target.checked)} className="accent-amber-500" /> {bi(lang, "وجود أطفال", "Kids at home")}</label>
            <label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={lowShedding} onChange={(e) => setLowShedding(e.target.checked)} className="accent-amber-500" /> {bi(lang, "تساقط شعر منخفض", "Low shedding preference")}</label>
            <label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={guardPriority} onChange={(e) => setGuardPriority(e.target.checked)} className="accent-amber-500" /> {bi(lang, "أولوية حراسة", "Guarding priority")}</label>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {matches.map((m, idx) => (
              <div key={m.breed.id} className={`bg-white dark:bg-slate-900 rounded-2xl p-4 border ${idx === 0 ? "border-amber-500 ring-2 ring-amber-500/20" : "border-slate-200 dark:border-slate-800"} flex gap-3.5 items-center`}>
                <img src={m.breed.imageUrl} alt={bi(lang, m.breed.nameAr, m.breed.nameEn)} width={80} height={80} loading="lazy" decoding="async" className="w-20 h-20 rounded-2xl object-cover shrink-0" />
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-black truncate">{bi(lang, m.breed.nameAr, m.breed.nameEn)}</h4>
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-xs font-black tabular-nums">{m.matchPct}%</span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">{bi(lang, m.explanationAr, m.explanationEn || m.explanationAr)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === "compare" && breedA && breedB && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <select aria-label={bi(lang, "السلالة الأولى للمقارنة", "First breed to compare")} value={compA} onChange={(e) => setCompA(e.target.value)} className="p-2.5 rounded-xl border border-amber-300 bg-amber-50/50 dark:bg-slate-800 text-sm font-bold">
              {breeds.map((b) => <option key={b.id} value={b.id}>{bi(lang, b.nameAr, b.nameEn)}</option>)}
            </select>
            <select aria-label={bi(lang, "السلالة الثانية للمقارنة", "Second breed to compare")} value={compB} onChange={(e) => setCompB(e.target.value)} className="p-2.5 rounded-xl border border-sky-300 bg-sky-50/50 dark:bg-slate-800 text-sm font-bold">
              {breeds.map((b) => <option key={b.id} value={b.id}>{bi(lang, b.nameAr, b.nameEn)}</option>)}
            </select>
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 leading-relaxed">
            {bi(
              lang,
              "منهجية التقييم (1–10): جميع المؤشرات أدناه (بما فيها تحمل الحر والطاقة والتدريب) تقديرات إرشادية نوعية مستخلصة من طبيعة الفراء والبنية ووظيفة السلالة في معايير FCI/AKC لمقارنة الملاءمة المنزلية، وليست قياساً بيطرياً أو فسيولوجياً مخبرياً.",
              "Rating Methodology (1–10): Comparative lifestyle scores (energy, trainability, apartment fit, heat tolerance) are editorial estimates inferred from coat type, morphology, and FCI/AKC breed role descriptions — not empirical physiological test scores."
            )}
          </p>
          <RadarSvg a={breedA} b={breedB} lang={lang} />
        </div>
      )}

      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="breed-modal-title"
          onKeyDown={(e) => { if (e.key === "Escape") setSelected(null); }}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overscroll-contain"
        >
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 id="breed-modal-title" className="text-xl font-black">{bi(lang, `${selected.nameAr} (${selected.nameEn})`, selected.nameEn)}</h3>
                <p className="text-xs text-amber-600 dark:text-amber-400 font-bold">{recognitionBadge(selected)} · {bi(lang, selected.originAr, selected.originEn)}</p>
              </div>
              <button
                ref={closeModalBtnRef}
                type="button"
                onClick={() => setSelected(null)}
                aria-label={bi(lang, "إغلاق تفاصيل السلالة", "Close breed details")}
                className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{bi(lang, selected.descriptionAr, selected.descriptionEn)}</p>
            {lang === "ar" && (
              <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/30 text-xs">
                <strong className="block text-rose-700 dark:text-rose-300">الفحوصات الوراثية الموصى بها:</strong>
                <span>{selected.healthTestsAr}</span>
              </div>
            )}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 text-[11px] space-y-2 text-slate-600 dark:text-slate-300">
              <div className="flex items-center gap-2 font-bold">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{bi(lang, "المصادر المرجعية الرسمية وآخر مراجعة:", "Official Registry Sources & Last Review:")} {selected.lastReviewedAt}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {(selected.officialLinks || []).map((lnk) => (
                  <a
                    key={lnk.url + lnk.label}
                    href={lnk.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-amber-600 font-bold underline"
                  >
                    {lnk.label} ↗
                  </a>
                ))}
              </div>
              <div className="text-[10px] text-slate-500">
                {bi(lang, "مصدر الصورة والترخيص:", "Photo Source & License:")}{" "}
                <a
                  href={selected.imageSourceUrl || "https://commons.wikimedia.org"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-semibold text-sky-600"
                >
                  {selected.imageLicense || "Wikimedia Commons"} ({selected.imageAttribution || "Contributor"}) ↗
                </a>
              </div>
              <p className="text-[10px] text-slate-500 leading-relaxed">
                {bi(
                  lang,
                  "ملاحظة منهجية: درجات الخصائص (من 1 إلى 10) استرشادية مقارنة مستندة لسمات المعيار (الفراء/الوظيفة/الحجم)، ويختلف كل كلب فردياً تبعاً للتنشئة والرعاية والظروف البيئية.",
                  "Methodology Note: 1–10 trait ratings are comparative editorial estimates inferred from breed standards and coat/role traits; individual dogs vary by lineage, environment, and care."
                )}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function RadarSvg({ a, b, lang }: { a: BreedRow; b: BreedRow; lang: AppLang }) {
  const axes = [
    { label: bi(lang, "الطاقة", "Energy"), va: a.ratings.energy, vb: b.ratings.energy },
    { label: bi(lang, "التدريب", "Trainability"), va: a.ratings.train, vb: b.ratings.train },
    { label: bi(lang, "العائلة", "Family"), va: a.ratings.family, vb: b.ratings.family },
    { label: bi(lang, "الشقق", "Apartment"), va: a.ratings.apartment, vb: b.ratings.apartment },
    { label: bi(lang, "الحراسة", "Guarding"), va: a.ratings.guard, vb: b.ratings.guard },
    { label: bi(lang, "تحمل الحر", "Heat Tol."), va: a.ratings.heatTolerance, vb: b.ratings.heatTolerance }
  ];
  const cx = 170, cy = 140, radius = 95;
  const pt = (i: number, val: number) => {
    const ang = (Math.PI * 2 * i) / axes.length - Math.PI / 2;
    const r = (val / 10) * radius;
    return [cx + r * Math.cos(ang), cy + r * Math.sin(ang)];
  };
  const poly = (isA: boolean) => axes.map((ax, i) => pt(i, isA ? ax.va : ax.vb).join(",")).join(" ");

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 340 280" className="w-full max-w-sm">
        {[2, 4, 6, 8, 10].map((lvl) => (
          <polygon key={lvl} points={axes.map((_, i) => pt(i, lvl).join(",")).join(" ")} fill="none" stroke="rgba(148,163,184,0.3)" />
        ))}
        <polygon points={poly(true)} fill="rgba(245,158,11,0.28)" stroke="#f59e0b" strokeWidth="2.5" />
        <polygon points={poly(false)} fill="rgba(14,165,233,0.25)" stroke="#0ea5e9" strokeWidth="2.5" />
        {axes.map((ax, i) => {
          const [lx, ly] = pt(i, 11.7);
          return <text key={ax.label} x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" className="fill-slate-600 dark:fill-slate-300 text-[10px] font-bold">{ax.label}</text>;
        })}
      </svg>
      <div className="flex gap-6 text-xs font-bold mt-2">
        <span className="text-amber-600">● {bi(lang, a.nameAr, a.nameEn)}</span>
        <span className="text-sky-600">● {bi(lang, b.nameAr, b.nameEn)}</span>
      </div>
    </div>
  );
}
