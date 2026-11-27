"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ScanSearch, Sparkles, Download, Share2, UserRound } from "lucide-react";
import type { AuthUser } from "./AuthModal";
import { bi, type AppLang } from "@/modules/i18n/localization";

const PERSONALITY_QUESTIONS = [
  {
    qAr: "كيف يتصرف كلبك عند رؤية ضيف جديد في المنزل؟",
    qEn: "How does your dog respond when a new guest enters the home?",
    opts: [
      { labelAr: "يركض للترحيب بحماس وذيل يدور بسعادة", labelEn: "Runs to greet cheerfully with a spinning tail", trait: "social" },
      { labelAr: "يراقب بهدوء وثبات ويقف بينك وبين الباب", labelEn: "Watches calmly and stands between you and the door", trait: "guardian" },
      { labelAr: "يشم كل شيء بحماس ويريد الخروج لاستكشاف الحديقة", labelEn: "Sniffs everything eagerly and wants to explore outdoors", trait: "explorer" },
      { labelAr: "يلقي نظرة سريعة ثم يعود للنوم على وسادته", labelEn: "Glances briefly then goes right back to napping", trait: "zen" }
    ]
  },
  {
    qAr: "ما نشاطه المفضل في وقت الفراغ؟",
    qEn: "What is their favorite free-time activity?",
    opts: [
      { labelAr: "الجري والبحث عن الروائح الجديدة", labelEn: "Sprinting and tracking new outdoor scents", trait: "explorer" },
      { labelAr: "اللعب مع الكلاب والأطفال في الحديقة", labelEn: "Playing with dogs and children at the park", trait: "social" },
      { labelAr: "مراقبة الشارع من النافذة بيقظة", labelEn: "Alertly watching the street from the window", trait: "guardian" },
      { labelAr: "الاسترخاء بجانبك أثناء العمل أو المشاهدة", labelEn: "Lounging quietly beside you while you work", trait: "zen" }
    ]
  },
  {
    qAr: "كيف يستجيب لأوامر التدريب الجديدة؟",
    qEn: "How do they respond to new training cues?",
    opts: [
      { labelAr: "سريع جداً مقابل المكافآت والثناء الاجتماعي", labelEn: "Quick and eager for treats and social praise", trait: "social" },
      { labelAr: "يركز بجدية ويلتزم بالتعليمات بدقة", labelEn: "Laser-focused and follows rules consistently", trait: "guardian" },
      { labelAr: "يتحمس للألغاز وألعاب البحث عن المخفي", labelEn: "Thrives on puzzle toys and hide-and-seek sniffing", trait: "explorer" },
      { labelAr: "يفضل الجلسات القصيرة الهادئة دون صخب", labelEn: "Prefers calm, low-key short sessions", trait: "zen" }
    ]
  }
];

const PERSONA_PROFILES: Record<string, { titleAr: string; titleEn: string; humanPersonaAr: string; humanPersonaEn: string; badgeColor: string }> = {
  explorer: {
    titleAr: "المستكشف المغامر",
    titleEn: "The Trail Explorer",
    humanPersonaAr: "لو كان كلبي إنساناً لكان رحّالة ومصوّر طبيعة يعشق خرائط الصحراء والقهوة المختصة صباحاً.",
    humanPersonaEn: "If my dog were human, they would be an expedition photographer obsessed with maps and morning espresso.",
    badgeColor: "#f59e0b"
  },
  guardian: {
    titleAr: "الحارس النبيل اليقظ",
    titleEn: "The Noble Guardian",
    humanPersonaAr: "لو كان كلبي إنساناً لكان قائد فريق أمن استراتيجي قليل الكلام، شديد الوفاء والالتزام.",
    humanPersonaEn: "If my dog were human, they would be a calm strategic protector of few words and fierce loyalty.",
    badgeColor: "#0ea5e9"
  },
  social: {
    titleAr: "الاجتماعي المحبوب",
    titleEn: "The Social Butterfly",
    humanPersonaAr: "لو كان كلبي إنساناً لكان منسّق فعاليات بشوشاً يعرف جميع الجيران ويصنع أجواء مبهجة في كل لقاء.",
    humanPersonaEn: "If my dog were human, they would be the neighborhood event host who remembers everyone's name.",
    badgeColor: "#10b981"
  },
  zen: {
    titleAr: "الحكيم الهادئ",
    titleEn: "The Zen Philosopher",
    humanPersonaAr: "لو كان كلبي إنساناً لكان قارئ فلسفة يفضّل الأجواء الهادئة والأريكة الدافئة على ضوضاء الحفلات.",
    humanPersonaEn: "If my dog were human, they would read philosophy on a warm sofa and skip loud parties.",
    badgeColor: "#8b5cf6"
  }
};

export function ViralStudioHub({ user, lang = "ar" }: { user: AuthUser | null; lang?: AppLang }) {
  const [subTab, setSubTab] = useState<"scanner" | "identity" | "quiz">("scanner");

  const [scanSize, setScanSize] = useState<"small" | "medium" | "large" | "unknown">("medium");
  const [scanCoat, setScanCoat] = useState<"short" | "medium" | "curly" | "double_thick" | "unknown">("medium");
  const [scanEars, setScanEars] = useState<"upright" | "floppy" | "half" | "unknown">("floppy");
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [scanResult, setScanResult] = useState<{
    modelVersion: string;
    abstained: boolean;
    abstentionReasonAr?: string;
    candidates: Array<{ breedId: string; nameAr: string; nameEn: string; confidencePct: number; traitReasonAr: string }>;
    morphologicalSummaryAr: string;
    disclaimerAr: string;
  } | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [uploadMeta, setUploadMeta] = useState<string | null>(null);

  const [pet, setPet] = useState<{ id: string; name: string; breedLabel: string; weightKg: number; dob: string; personalityTag: string; qrPublicToken: string } | null>(null);
  const [selectedTraitKey, setSelectedTraitKey] = useState<string>("explorer");
  const [quizIdx, setQuizIdx] = useState(0);
  const [scores, setScores] = useState<Record<string, number>>({ explorer: 0, guardian: 0, social: 0, zen: 0 });
  const [quizDone, setQuizDone] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    fetch("/api/pets")
      .then((r) => r.json())
      .then((d) => {
        if (d.pets?.[0]) setPet(d.pets[0]);
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    drawIdentityCardCanvas();
  }, [pet, selectedTraitKey, subTab, lang]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setScanError(null);
    setUploadMeta(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setScanError(bi(lang, "يُسمح فقط بصور JPEG أو PNG أو WebP", "Only JPEG, PNG, or WebP images are allowed"));
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setScanError(bi(lang, "الحد الأقصى لحجم الصورة 4 ميجابايت", "Maximum image size is 4 MB"));
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result);
      setImageDataUrl(dataUrl);
      try {
        const upRes = await fetch("/api/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ imageDataUrl: dataUrl, folder: "scanner" })
        });
        const upJson = await upRes.json();
        if (!upRes.ok) {
          setScanError(upJson.error || bi(lang, "فشل التحقق من بصمة الملف", "Magic-byte validation failed"));
          setImageDataUrl(undefined);
          return;
        }
        setUploadMeta(`${upJson.storageProvider} · ${Math.round((upJson.bytes || 0) / 1024)} KB`);
      } catch {
        // Keep dataUrl preview available offline
      }
    };
    reader.readAsDataURL(file);
  }

  async function runScanner() {
    setScanError(null);
    const res = await fetch("/api/ai/scanner", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        imageDataUrl,
        lang,
        observedTraits: { size: scanSize, coat: scanCoat, ears: scanEars }
      })
    });
    const json = await res.json();
    if (!res.ok) {
      setScanError(json.error || bi(lang, "تعذر التحليل", "Scan failed"));
      return;
    }
    setScanResult(json);
  }

  async function pickQuizOption(trait: string) {
    const updated = { ...scores, [trait]: (scores[trait] || 0) + 1 };
    setScores(updated);
    if (quizIdx < PERSONALITY_QUESTIONS.length - 1) {
      setQuizIdx(quizIdx + 1);
    } else {
      const winner = Object.entries(updated).sort((a, b) => b[1] - a[1])[0][0];
      setSelectedTraitKey(winner);
      setQuizDone(true);
      if (pet) {
        await fetch(`/api/pets/${pet.id}/records`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "personality", personalityTag: PERSONA_PROFILES[winner].titleAr })
        });
      }
    }
  }

  function drawIdentityCardCanvas() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const persona = PERSONA_PROFILES[selectedTraitKey] || PERSONA_PROFILES.explorer;
    const dogName = pet?.name || bi(lang, "صقر (بطاقة تجريبية)", "Saqr (Demo Card)");
    const dogBreed = pet?.breedLabel || bi(lang, "السلوقي العربي", "Arabian Saluki");
    const qrToken = pet?.qrPublicToken || "qr-saqr-demo-2026";

    const grad = ctx.createLinearGradient(0, 0, 720, 720);
    grad.addColorStop(0, "#0f172a");
    grad.addColorStop(1, "#451a03");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 720, 720);

    ctx.strokeStyle = persona.badgeColor;
    ctx.lineWidth = 8;
    ctx.strokeRect(24, 24, 672, 672);

    ctx.fillStyle = "#fbbf24";
    ctx.font = "bold 22px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("CANINEVERSE · DIGITAL DOG IDENTITY", 360, 86);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 48px sans-serif";
    ctx.fillText(dogName, 360, 185);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "bold 26px sans-serif";
    ctx.fillText(dogBreed, 360, 235);

    ctx.fillStyle = persona.badgeColor;
    ctx.fillRect(160, 290, 400, 64);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 28px sans-serif";
    ctx.fillText(bi(lang, pet?.personalityTag || persona.titleAr, persona.titleEn), 360, 332);

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "20px sans-serif";
    const text = bi(lang, persona.humanPersonaAr, persona.humanPersonaEn);
    const words = text.split(" ");
    let line = "";
    let y = 435;
    for (const w of words) {
      if ((line + " " + w).length > 42) {
        ctx.fillText(line, 360, y);
        line = w;
        y += 34;
      } else {
        line = line ? line + " " + w : w;
      }
    }
    if (line) ctx.fillText(line, 360, y);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 18px monospace";
    ctx.fillText(`QR ID: /card/${qrToken}`, 360, 640);
  }

  function downloadCardPng() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `canineverse-id-${pet?.qrPublicToken || "card"}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  function copyShareLink() {
    const url = `${window.location.origin}/card/${pet?.qrPublicToken || "qr-saqr-demo-2026"}`;
    navigator.clipboard?.writeText(url);
    setCopiedMsg(bi(lang, `تم نسخ الرابط للمشاركة: ${url}`, `Share link copied: ${url}`));
  }

  const persona = PERSONA_PROFILES[selectedTraitKey] || PERSONA_PROFILES.explorer;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <button onClick={() => setSubTab("scanner")} className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-2 ${subTab === "scanner" ? "bg-amber-500 text-white border-amber-500" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"}`}>
          <ScanSearch className="w-4 h-4" /><span>{bi(lang, "AI Dog Scanner (تحديد السلالة)", "AI Dog Breed Scanner")}</span>
        </button>
        <button onClick={() => setSubTab("identity")} className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-2 ${subTab === "identity" ? "bg-amber-500 text-white border-amber-500" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"}`}>
          <UserRound className="w-4 h-4" /><span>{bi(lang, "بطاقة الهوية و«لو كان كلبي إنساناً»", "Shareable ID & “If My Dog Were Human”")}</span>
        </button>
        <button onClick={() => setSubTab("quiz")} className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-2 ${subTab === "quiz" ? "bg-amber-500 text-white border-amber-500" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"}`}>
          <Sparkles className="w-4 h-4" /><span>{bi(lang, "اختبار شخصية الكلب القابل للمشاركة", "Dog Personality Quiz")}</span>
        </button>
      </div>

      {subTab === "scanner" && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4 text-xs">
            <h2 className="text-lg font-black">{bi(lang, "AI Dog Scanner — التحليل الاحتمالي للسلالة", "AI Dog Scanner — Probabilistic Breed Analysis")}</h2>
            <p className="text-slate-500">
              {bi(lang, "ارفع صورة الكلب (JPEG/PNG/WebP حتى 4MB) أو حدد السمات الظاهرية لعرض أعلى 3 سلالات مرشحة مع درجة الثقة.", "Upload a dog photo (JPEG/PNG/WebP up to 4MB) or select observed morphological traits.")}
            </p>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFileChange} className="block w-full text-xs border border-slate-200 dark:border-slate-700 rounded-xl p-2 bg-slate-50 dark:bg-slate-800" />
            {imageDataUrl && (
              <div className="space-y-1">
                <img src={imageDataUrl} alt="Preview" className="h-36 rounded-2xl object-cover" />
                {uploadMeta && <span className="inline-block text-[10px] font-jakarta text-emerald-600 font-bold">Verified upload: {uploadMeta}</span>}
              </div>
            )}
            <div className="grid grid-cols-3 gap-2">
              <select value={scanSize} onChange={(e) => setScanSize(e.target.value as never)} className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold">
                <option value="small">{bi(lang, "حجم صغير", "Small Size")}</option>
                <option value="medium">{bi(lang, "حجم متوسط", "Medium Size")}</option>
                <option value="large">{bi(lang, "حجم كبير", "Large Size")}</option>
                <option value="unknown">{bi(lang, "حجم غير محدد", "Unknown Size")}</option>
              </select>
              <select value={scanCoat} onChange={(e) => setScanCoat(e.target.value as never)} className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold">
                <option value="short">{bi(lang, "شعر قصير", "Short Coat")}</option>
                <option value="medium">{bi(lang, "فراء متوسط", "Medium Coat")}</option>
                <option value="curly">{bi(lang, "مجعد (بودل)", "Curly Coat")}</option>
                <option value="double_thick">{bi(lang, "كثيف مزدوج", "Thick Double Coat")}</option>
                <option value="unknown">{bi(lang, "فراء غير محدد", "Unknown Coat")}</option>
              </select>
              <select value={scanEars} onChange={(e) => setScanEars(e.target.value as never)} className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold">
                <option value="floppy">{bi(lang, "أذن متدلية", "Floppy Ears")}</option>
                <option value="upright">{bi(lang, "أذن منتصبة", "Upright Ears")}</option>
                <option value="half">{bi(lang, "نصف مثنية", "Half-Prick Ears")}</option>
                <option value="unknown">{bi(lang, "أذن غير محددة", "Unknown Ears")}</option>
              </select>
            </div>
            {scanError && <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700 font-bold">{scanError}</div>}
            <button onClick={runScanner} className="w-full py-3 rounded-xl bg-amber-500 text-white font-bold">
              {bi(lang, "تشغيل الفحص الاحتمالي", "Run Breed Scan")}
            </button>
          </div>

          {scanResult && (
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/30 text-sky-700 dark:text-sky-300 font-jakarta font-bold text-[10px]">
                  Model: {scanResult.modelVersion}
                </span>
                <span className={`px-2.5 py-1 rounded-lg font-bold text-[10px] ${scanResult.abstained ? "bg-rose-100 text-rose-800" : "bg-emerald-100 text-emerald-800"}`}>
                  {scanResult.abstained
                    ? bi(lang, "رفض التخمين الآمن (Abstained)", "Abstained Safely")
                    : bi(lang, "نتيجة موثوقة نسبياً", "Reliable Match Range")}
                </span>
              </div>

              {scanResult.abstained ? (
                <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 space-y-1.5">
                  <strong className="block">{bi(lang, "تم الامتناع عن التصنيف (سياسة الموثوقية)", "Abstention Policy Triggered")}</strong>
                  <p>{scanResult.abstentionReasonAr}</p>
                </div>
              ) : (
                <>
                  <p className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800 font-semibold">{scanResult.morphologicalSummaryAr}</p>
                  {scanResult.candidates.map((c) => (
                    <div key={c.breedId} className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-1.5">
                      <div className="flex justify-between font-black">
                        <span>{bi(lang, `${c.nameAr} (${c.nameEn})`, c.nameEn)}</span>
                        <span className="text-amber-600">{c.confidencePct}% {bi(lang, "ثقة", "conf.")}</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div className="h-full bg-amber-500" style={{ width: `${c.confidencePct}%` }} />
                      </div>
                      <p className="text-slate-500">{c.traitReasonAr}</p>
                    </div>
                  ))}
                </>
              )}
              <p className="text-[11px] text-rose-600 dark:text-rose-300 font-semibold">{scanResult.disclaimerAr}</p>
            </div>
          )}
        </div>
      )}

      {subTab === "identity" && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
          <div className="space-y-4 text-xs">
            <h2 className="text-xl font-black">{bi(lang, "بطاقة الهوية الرقمية القابلة للتنزيل والمشاركة", "Downloadable & Shareable Dog ID Card")}</h2>
            <p className="text-slate-500">{bi(lang, "اختر نمط شخصية كلبك أو أجرِ الاختبار، ثم نزّل البطاقة كصورة PNG جاهزة للمشاركة.", "Select a personality archetype or run the quiz, then export a ready-to-share PNG card.")}</p>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(PERSONA_PROFILES).map(([key, val]) => (
                <button
                  key={key}
                  onClick={() => setSelectedTraitKey(key)}
                  className={`p-3 rounded-xl border font-bold text-start ${selectedTraitKey === key ? "border-amber-500 bg-amber-50 dark:bg-amber-950/30" : "border-slate-200 dark:border-slate-700"}`}
                >
                  {bi(lang, val.titleAr, val.titleEn)}
                </button>
              ))}
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 space-y-1">
              <strong className="text-amber-600 block">{bi(lang, "لو كان كلبي إنساناً (Humanized Dog):", "If My Dog Were Human:")}</strong>
              <p className="leading-relaxed font-semibold">{bi(lang, persona.humanPersonaAr, persona.humanPersonaEn)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={downloadCardPng} className="px-4 py-2.5 rounded-xl bg-amber-500 text-white font-bold flex items-center gap-1.5">
                <Download className="w-4 h-4" /><span>{bi(lang, "تنزيل البطاقة (PNG)", "Download PNG Card")}</span>
              </button>
              <button onClick={copyShareLink} className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 text-white font-bold flex items-center gap-1.5">
                <Share2 className="w-4 h-4" /><span>{bi(lang, "نسخ رابط المشاركة", "Copy Public Link")}</span>
              </button>
              <Link href={`/card/${pet?.qrPublicToken || "qr-saqr-demo-2026"}`} className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 font-bold">
                {bi(lang, "فتح الصفحة العامة", "Open Public Page")}
              </Link>
            </div>
            {copiedMsg && <p className="text-emerald-600 font-bold">{copiedMsg}</p>}
          </div>
          <div className="flex justify-center">
            <canvas ref={canvasRef} width={720} height={720} className="w-full max-w-sm rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800" />
          </div>
        </div>
      )}

      {subTab === "quiz" && (
        <div className="max-w-2xl mx-auto bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 space-y-5">
          {!quizDone ? (
            <>
              <span className="text-xs font-bold text-amber-600">
                {bi(lang, `السؤال ${quizIdx + 1} من ${PERSONALITY_QUESTIONS.length}`, `Question ${quizIdx + 1} of ${PERSONALITY_QUESTIONS.length}`)}
              </span>
              <h3 className="text-lg font-black">{bi(lang, PERSONALITY_QUESTIONS[quizIdx].qAr, PERSONALITY_QUESTIONS[quizIdx].qEn)}</h3>
              <div className="space-y-2.5">
                {PERSONALITY_QUESTIONS[quizIdx].opts.map((o) => (
                  <button
                    key={o.labelEn}
                    onClick={() => pickQuizOption(o.trait)}
                    className="w-full text-start p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-amber-500 text-xs font-bold"
                  >
                    {bi(lang, o.labelAr, o.labelEn)}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="text-center space-y-4">
              <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                {bi(lang, "اكتمل تحليل الشخصية", "Personality Quiz Complete")}
              </span>
              <h3 className="text-2xl font-black">{bi(lang, persona.titleAr, persona.titleEn)}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300">{bi(lang, persona.humanPersonaAr, persona.humanPersonaEn)}</p>
              <div className="flex justify-center gap-3">
                <button onClick={() => setSubTab("identity")} className="px-5 py-2.5 rounded-xl bg-amber-500 text-white text-xs font-bold">
                  {bi(lang, "توليد بطاقة الهوية القابلة للمشاركة", "Generate ID Card")}
                </button>
                <button onClick={() => { setQuizIdx(0); setQuizDone(false); setScores({ explorer: 0, guardian: 0, social: 0, zen: 0 }); }} className="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold">
                  {bi(lang, "إعادة الاختبار", "Retake Quiz")}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
