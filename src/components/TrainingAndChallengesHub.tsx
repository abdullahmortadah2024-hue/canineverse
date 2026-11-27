"use client";

import { useEffect, useRef, useState } from "react";
import { Award, Timer, Target, Radio, BrainCircuit } from "lucide-react";
import type { AuthUser } from "./AuthModal";
import { bi, type AppLang } from "@/modules/i18n/localization";

const TRAINING_ROADMAP = [
  { id: "tr-1", weekAr: "الأسبوع 1", weekEn: "Week 1", titleAr: "شحن الـ Clicker: نقرة واحدة يعقبها فوراً مكافأة (15 تكراراً في 3 دقائق)", titleEn: "Charge the Clicker: 1 click followed immediately by reward (15 reps in 3 min)" },
  { id: "tr-2", weekAr: "الأسبوع 1", weekEn: "Week 1", titleAr: "تثبيت الاسم والتواصل البصري (Watch Me): المكافأة عند النظر لعينيك", titleEn: "Name & Watch Me: Reward voluntary eye contact instantly" },
  { id: "tr-3", weekAr: "الأسبوع 2", weekEn: "Week 2", titleAr: "أمر الجلوس والانبطاح (Sit & Down) بالإشارة الصامتة", titleEn: "Sit & Down using silent hand signals" },
  { id: "tr-4", weekAr: "الأسبوع 2", weekEn: "Week 2", titleAr: "أمر الثبات والانتظار (Stay + Release) لمدة 30 ثانية", titleEn: "Stay + Release cue for 30 calm seconds" },
  { id: "tr-5", weekAr: "الأسبوع 3", weekEn: "Week 3", titleAr: "الترك والامتناع (Leave It) أمام مكافأة مكشوفة", titleEn: "Leave It impulse control around exposed treats" },
  { id: "tr-6", weekAr: "الأسبوع 3", weekEn: "Week 3", titleAr: "الاستدعاء الموثوق (Emergency Recall) بحبل 10 أمتار", titleEn: "Reliable Emergency Recall on a 10m long line" },
  { id: "tr-7", weekAr: "الأسبوع 4", weekEn: "Week 4", titleAr: "المشي المنضبط دون شد المقود (Loose-Leash Heel)", titleEn: "Loose-Leash Walking without pulling" },
  { id: "tr-8", weekAr: "الأسبوع 4", weekEn: "Week 4", titleAr: "ألعاب الشم وتهدئة الاستثارة (Nosework & Place)", titleEn: "Scent Nosework & Place calm decompression" }
];

export function TrainingAndChallengesHub({
  user,
  lang = "ar",
  onOpenLab
}: {
  user: AuthUser | null;
  lang?: AppLang;
  onOpenLab?: () => void;
}) {
  const [subTab, setSubTab] = useState<"curriculum" | "analyzer" | "tools">("curriculum");
  const [petId, setPetId] = useState<string | null>(null);
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);
  const [labCreatedMsg, setLabCreatedMsg] = useState<string | null>(null);

  const [tailPosture, setTailPosture] = useState<"relaxed_wag" | "high_stiff" | "tucked_low" | "play_bow">("play_bow");
  const [earAndFace, setEarAndFace] = useState<"soft_relaxed" | "whale_eye_lip_lick" | "pinned_back" | "hyper_alert">("soft_relaxed");
  const [context, setContext] = useState<"door_guests" | "leash_walk" | "alone_home" | "playing_dogs" | "handling_food">("leash_walk");
  const [behaviorRes, setBehaviorRes] = useState<{
    stateTitleAr: string;
    riskLevel: string;
    confidencePct: number;
    interpretationAr: string;
    coachPlan3Days: string[];
    avoidAr: string;
    limitsNoteAr: string;
    epistemicTier?: string;
    linkedEvidenceNodeId?: string | null;
  } | null>(null);

  const [secondsLeft, setSecondsLeft] = useState(300);
  const [timerRunning, setTimerRunning] = useState(false);
  const [clicks, setClicks] = useState(0);
  const [freq, setFreq] = useState(12500);
  const [whistling, setWhistling] = useState(false);
  const whistleRef = useRef<{ ctx: AudioContext; osc: OscillatorNode; timer: ReturnType<typeof setTimeout> } | null>(null);

  useEffect(() => {
    fetch("/api/pets")
      .then((r) => r.json())
      .then((d) => {
        if (d.pets?.[0]?.id) {
          setPetId(d.pets[0].id);
          fetch(`/api/training?petId=${encodeURIComponent(d.pets[0].id)}`)
            .then((r) => r.json())
            .then((tp) => setCompletedSteps(tp.completedSteps || []));
        }
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setTimerRunning(false);
          triggerClicker();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  async function toggleStep(stepId: string) {
    const nextDone = !completedSteps.includes(stepId);
    setCompletedSteps((prev) => (nextDone ? [...prev, stepId] : prev.filter((s) => s !== stepId)));
    if (petId) {
      await fetch("/api/training", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ petId, stepId, completed: nextDone })
      });
    }
  }

  async function runBehaviorAnalysis() {
    const res = await fetch("/api/ai/behavior", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ petId, tailPosture, earAndFace, context, ageMonths: 18, lang })
    });
    const json = await res.json();
    setBehaviorRes(json);
  }

  function triggerClicker() {
    setClicks((c) => c + 1);
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      [0, 0.018].forEach((offset, idx) => {
        const size = Math.floor(ctx.sampleRate * 0.008);
        const buf = ctx.createBuffer(1, size, ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < size; i++) ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (size * 0.25));
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.value = idx === 0 ? 3400 : 4800;
        filter.Q.value = 2.5;
        src.connect(filter);
        filter.connect(ctx.destination);
        src.start(now + offset);
      });
    } catch {}
  }

  function toggleWhistle() {
    if (whistleRef.current) {
      clearTimeout(whistleRef.current.timer);
      try { whistleRef.current.osc.stop(); whistleRef.current.ctx.close(); } catch {}
      whistleRef.current = null;
      setWhistling(false);
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.22, now + 0.05);
      gain.gain.setValueAtTime(0.22, now + 1.85);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 2.0);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      setWhistling(true);
      const timer = setTimeout(() => {
        try { osc.stop(); ctx.close(); } catch {}
        whistleRef.current = null;
        setWhistling(false);
      }, 2000);
      whistleRef.current = { ctx, osc, timer };
    } catch {}
  }

  const pct = Math.round((completedSteps.length / TRAINING_ROADMAP.length) * 100);
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <button onClick={() => setSubTab("curriculum")} className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-2 ${subTab === "curriculum" ? "bg-amber-500 text-white border-amber-500" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"}`}>
          <Award className="w-4 h-4" /><span>{bi(lang, "خطة التدريب وتحدي 30 يوماً", "30-Day Training Roadmap")}</span>
        </button>
        <button onClick={() => setSubTab("analyzer")} className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-2 ${subTab === "analyzer" ? "bg-amber-500 text-white border-amber-500" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"}`}>
          <BrainCircuit className="w-4 h-4" /><span>{bi(lang, "AI Behavior Analyzer ومدرب التكيّف", "AI Behavior Analyzer & Coach")}</span>
        </button>
        <button onClick={() => setSubTab("tools")} className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-2 ${subTab === "tools" ? "bg-amber-500 text-white border-amber-500" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"}`}>
          <Radio className="w-4 h-4" /><span>{bi(lang, "مؤقت الجلسة، Clicker وصفارة الترددات", "Drill Timer, Clicker & Whistle")}</span>
        </button>
      </div>

      {subTab === "curriculum" && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-black">{bi(lang, "أكاديمية الطاعة وتحدي 30 يوماً", "Positive Obedience Academy & 30-Day Challenge")}</h2>
              <p className="text-xs text-slate-500">
                {petId
                  ? bi(lang, "يتم حفظ التقدم تلقائياً في قاعدة البيانات لملف كلبك النشط.", "Progress automatically syncs to your dog's Digital Twin and Evidence Graph.")
                  : bi(lang, "سجّل الدخول لحفظ التقدم في قاعدة البيانات.", "Sign in to save milestones to your dog's database profile.")}
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-black">
              {pct}% {bi(lang, `مكتمل (${completedSteps.length}/${TRAINING_ROADMAP.length})`, `Complete (${completedSteps.length}/${TRAINING_ROADMAP.length})`)}
            </span>
          </div>
          <div className="w-full h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div className="h-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-all" style={{ width: `${pct}%` }} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {TRAINING_ROADMAP.map((st) => {
              const done = completedSteps.includes(st.id);
              return (
                <label key={st.id} className={`flex items-start gap-3 p-3.5 rounded-2xl border cursor-pointer ${done ? "bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300" : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700"}`}>
                  <input type="checkbox" checked={done} onChange={() => toggleStep(st.id)} className="mt-0.5 w-4 h-4 accent-amber-500" />
                  <div>
                    <span className="text-[10px] font-bold text-amber-600 block">{bi(lang, st.weekAr, st.weekEn)}</span>
                    <span className={`font-bold ${done ? "line-through text-slate-400" : ""}`}>{bi(lang, st.titleAr, st.titleEn)}</span>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {subTab === "analyzer" && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4 text-xs">
            <h3 className="text-base font-black">{bi(lang, "محلل السلوك وإشارات لغة الجسد + خطة 3 أيام", "Canine Body-Language Analyzer & 3-Day Plan")}</h3>
            <div>
              <label className="block font-bold mb-1">{bi(lang, "وضعية الذيل والحركة:", "Tail Posture & Motion:")}</label>
              <select value={tailPosture} onChange={(e) => setTailPosture(e.target.value as never)} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold">
                <option value="play_bow">{bi(lang, "انحناءة اللعب (Play Bow)", "Play Bow")}</option>
                <option value="relaxed_wag">{bi(lang, "ذيل مرتخٍ يتحرك بسلاسة", "Relaxed, Loose Wag")}</option>
                <option value="high_stiff">{bi(lang, "ذيل مرفوع ومتصلب يهتز من طرفه فقط", "High, Stiff Flagging Tail")}</option>
                <option value="tucked_low">{bi(lang, "ذيل منخفض أو مطوي بين الأرجل", "Low or Tucked Tail")}</option>
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">{bi(lang, "العين والأذن والفم:", "Eyes, Ears & Mouth:")}</label>
              <select value={earAndFace} onChange={(e) => setEarAndFace(e.target.value as never)} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold">
                <option value="soft_relaxed">{bi(lang, "عيون ناعمة وفم مرتخٍ", "Soft Eyes & Relaxed Jaw")}</option>
                <option value="whale_eye_lip_lick">{bi(lang, "عين الحوت (بياض العين) + لعق الشفاه", "Whale Eye & Lip Licking")}</option>
                <option value="pinned_back">{bi(lang, "أذنان مسحوبتان للخلف مع تثاؤب متكرر", "Pinned-Back Ears & Stress Yawning")}</option>
                <option value="hyper_alert">{bi(lang, "تحديق ثابت مع فم مغلق (تجمّد)", "Hard Stare & Freeze")}</option>
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">{bi(lang, "السياق الحالي:", "Observed Context:")}</label>
              <select value={context} onChange={(e) => setContext(e.target.value as never)} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold">
                <option value="leash_walk">{bi(lang, "أثناء المشي بالمقود", "On-Leash Walk")}</option>
                <option value="door_guests">{bi(lang, "عند وصول ضيوف للباب", "Guests at Front Door")}</option>
                <option value="handling_food">{bi(lang, "أثناء الأكل أو حراسة لعبة", "Food Bowl or Resource Guarding")}</option>
                <option value="alone_home">{bi(lang, "عند الخروج وترك الكلب وحده", "Left Alone at Home")}</option>
                <option value="playing_dogs">{bi(lang, "أثناء اللعب مع كلاب أخرى", "Playing with Other Dogs")}</option>
              </select>
            </div>
            <button onClick={runBehaviorAnalysis} className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold">
              {bi(lang, "تحليل السلوك وتوليد خطة التدريب", "Analyze Signals & Build 3-Day Plan")}
            </button>
          </div>

          {behaviorRes && (
            <div className="p-5 rounded-3xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-3 text-xs">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-amber-500 text-white font-bold">
                  {bi(lang, `ثقة التفسير: ${behaviorRes.confidencePct}%`, `Confidence: ${behaviorRes.confidencePct}%`)}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-purple-100 dark:bg-purple-950/50 text-purple-800 dark:text-purple-200 font-bold text-[10px]">
                  {behaviorRes.linkedEvidenceNodeId
                    ? bi(lang, "محفوظ كاستنتاج AI (Inferred) في التوأم الرقمي — يتطلب تجربة لترقيته", "Logged as AI Inference (Inferred) — Verify via Experiment")
                    : bi(lang, "استنتاج AI غير محفوظ (سجّل الدخول للربط بملف الكلب)", "Ephemeral AI Inference (Sign in to log)")}
                </span>
              </div>
              <h4 className="text-base font-black">{behaviorRes.stateTitleAr}</h4>
              <p className="leading-relaxed">{behaviorRes.interpretationAr}</p>
              <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-700">
                <strong>{bi(lang, "خطة المدرب التكيّفية لـ 3 أيام:", "3-Day Adaptive Coaching Plan:")}</strong>
                {behaviorRes.coachPlan3Days.map((step) => <p key={step} className="text-slate-600 dark:text-slate-300">• {step}</p>)}
              </div>
              <p className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-200 font-bold">{behaviorRes.avoidAr}</p>
              <p className="text-[10px] text-slate-400">{behaviorRes.limitsNoteAr}</p>
              {petId && behaviorRes.linkedEvidenceNodeId && (
                <div className="pt-2 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch("/api/intelligence/experiments", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          petId,
                          category: "behavior_desensitization",
                          titleAr: `${bi(lang, "متابعة:", "Follow-up:")} ${behaviorRes.stateTitleAr.slice(0, 45)}`,
                          hypothesisAr: behaviorRes.interpretationAr.slice(0, 140),
                          interventionAr: behaviorRes.coachPlan3Days[0] || "3-day desensitization protocol",
                          baselineMetricLabelAr: bi(lang, "درجة الهدوء في نفس السياق (1-10)", "Calm score in context (1-10)"),
                          baselineScore1To10: 4,
                          linkedEvidenceNodeId: behaviorRes.linkedEvidenceNodeId
                        })
                      });
                      if (res.ok) {
                        setLabCreatedMsg(bi(lang, "تم تحويل الاستنتاج إلى تجربة مقاسة في مختبر التوأم الرقمي!", "Converted into tracked lab experiment!"));
                        onOpenLab?.();
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-amber-500 text-white font-bold"
                  >
                    {bi(lang, "تحويل هذا الاستنتاج إلى تجربة متابعة مقاسة في المختبر ←", "Convert Inference to Tracked Lab Experiment →")}
                  </button>
                  {labCreatedMsg && <span className="text-emerald-600 font-bold">{labCreatedMsg}</span>}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {subTab === "tools" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 text-center space-y-4">
            <h3 className="text-base font-black flex items-center justify-center gap-2"><Timer className="w-5 h-5 text-emerald-500" /><span>{bi(lang, "مؤقت الجلسة المركزة", "Focused Drill Timer")}</span></h3>
            <div className="text-5xl font-black font-jakarta">{mm}:{ss}</div>
            <div className="flex gap-2">
              <button onClick={() => setTimerRunning(!timerRunning)} className="flex-1 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">{timerRunning ? bi(lang, "إيقاف", "Pause") : bi(lang, "بدء 5 دقائق", "Start 5 Min")}</button>
              <button onClick={() => { setTimerRunning(false); setSecondsLeft(300); }} className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold">{bi(lang, "إعادة", "Reset")}</button>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 text-center space-y-4">
            <h3 className="text-base font-black flex items-center justify-center gap-2"><Target className="w-5 h-5 text-amber-500" /><span>{bi(lang, `Clicker الميكانيكي (${clicks})`, `Mechanical Clicker (${clicks})`)}</span></h3>
            <button onClick={triggerClicker} className="w-32 h-32 mx-auto rounded-full bg-gradient-to-b from-amber-400 to-amber-600 text-white font-black text-lg shadow-lg active:scale-95 transition-transform flex items-center justify-center">
              CLICK
            </button>
            <button onClick={() => setClicks(0)} className="text-xs underline text-slate-500">{bi(lang, "تصفير", "Reset Count")}</button>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 space-y-4 text-xs">
            <h3 className="text-base font-black flex items-center gap-2"><Radio className="w-5 h-5 text-sky-500" /><span>{bi(lang, `صفارة الترددات (${freq.toLocaleString()} Hz)`, `Frequency Whistle (${freq.toLocaleString()} Hz)`)}</span></h3>
            <input type="range" min={6000} max={20000} step={250} value={freq} onChange={(e) => setFreq(Number(e.target.value))} className="w-full accent-sky-500" />
            <button onClick={toggleWhistle} className="w-full py-3 rounded-xl bg-sky-600 text-white font-bold">
              {whistling ? bi(lang, "إيقاف التردد", "Stop Tone") : bi(lang, "إطلاق صافرة (2 ثانية)", "Play Whistle (2s)")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
