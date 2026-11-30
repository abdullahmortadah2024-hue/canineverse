"use client";

import { useEffect, useState } from "react";
import {
  FlaskConical,
  GitBranch,
  HeartHandshake,
  ShieldAlert,
  CheckCircle2,
  Sparkles,
  PlusCircle,
  Scale,
  TrendingUp,
  RotateCw,
  Utensils,
  Compass
} from "lucide-react";
import { buildLifeTransitionPlan, type LifeTransitionStage } from "@/modules/intelligence/researchAndFood";
import { bi, type AppLang } from "@/modules/i18n/localization";

interface EvidenceNodeItem {
  id: string;
  domain: string;
  epistemicTier: "observed" | "inferred" | "validated";
  sourceType: string;
  summaryAr: string;
  confidencePct: number;
  revisionNumber: number;
  supersededByNodeId?: string | null;
  createdAt: string;
}

interface EvidenceRelationItem {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  relationType: "precedes" | "triggers" | "confounds" | "supports" | "contradicts";
  noteAr?: string | null;
}

interface ExperimentItem {
  id: string;
  category: string;
  titleAr: string;
  hypothesisAr: string;
  interventionAr: string;
  confoundersJson: string;
  durationDays: number;
  status: string;
  startedAt: string;
}

interface ExperimentObservationItem {
  id: string;
  experimentId: string;
  phase: "baseline_pre" | "mid_check" | "post_outcome";
  metricLabelAr: string;
  scoreScale1To10: number;
  notesAr: string;
  sourceType: string;
  observedAt: string;
}

interface AssessmentItem {
  id: string;
  experimentId: string;
  outcomeStatus: string;
  causalConfidence: "low_confounded" | "moderate_correlational" | "high_repeated_validated";
  promotedTier: "observed" | "validated";
  deltaScore: number;
  confoundersDetectedCount: number;
  summaryAr: string;
  assessedAt: string;
}

interface CohortPriorItem {
  cohortPriorRef: string;
  category: string;
  sampleSize: number;
  improvedRatePct: number;
  suggestedInterventionAr: string;
  cautionAr: string;
}

interface PredictiveAlertItem {
  id: string;
  severity: "attention" | "info";
  titleAr: string;
  detailAr: string;
  suggestedActionAr: string;
}

interface BaselineProfile {
  baselineWeightKg: number;
  baselineActivityMin: number;
  digestionBaseline: "normal" | "sensitive" | "variable";
  socialThresholdMeters: number;
  researchConsent: boolean;
}

const CONFOUNDER_OPTIONS = [
  { ar: "تبديل دواء أو مكمل", en: "Medication / Supplement Change" },
  { ar: "موجة حر شديدة", en: "Severe Heatwave" },
  { ar: "انتقال أو ضيوف بالمنزل", en: "Home Guests / Move" },
  { ar: "تغيّر ساعات المشي والنشاط", en: "Walk / Routine Shift" }
];

export function IntelligenceLabSection({
  petId,
  petName,
  allPets,
  lang = "ar"
}: {
  petId: string;
  petName: string;
  allPets: Array<{ id: string; name: string; breedLabel: string }>;
  lang?: AppLang;
}) {
  const [labTab, setLabTab] = useState<"experiments" | "food_transitions" | "replay" | "evidence" | "social" | "baseline">("experiments");
  const [baseline, setBaseline] = useState<BaselineProfile | null>(null);
  const [editWeight, setEditWeight] = useState(21.8);
  const [editActivity, setEditActivity] = useState(45);
  const [editThreshold, setEditThreshold] = useState(5);
  const [editDigestion, setEditDigestion] = useState<"normal" | "sensitive" | "variable">("normal");

  const [nodes, setNodes] = useState<EvidenceNodeItem[]>([]);
  const [relations, setRelations] = useState<EvidenceRelationItem[]>([]);
  const [counts, setCounts] = useState({ observed: 0, inferred: 0, validated: 0 });
  const [experiments, setExperiments] = useState<ExperimentItem[]>([]);
  const [observations, setObservations] = useState<ExperimentObservationItem[]>([]);
  const [assessments, setAssessments] = useState<AssessmentItem[]>([]);
  const [cohortPriors, setCohortPriors] = useState<CohortPriorItem[]>([]);
  const [predictiveAlerts, setPredictiveAlerts] = useState<PredictiveAlertItem[]>([]);

  const [expCategory, setExpCategory] = useState<"food_change" | "training_protocol" | "behavior_desensitization" | "environment_shift" | "social_intro">("food_change");
  const [expTitle, setExpTitle] = useState("");
  const [expHypothesis, setExpHypothesis] = useState("");
  const [expIntervention, setExpIntervention] = useState("");
  const [expMetricLabel, setExpMetricLabel] = useState("Digestion & Energy Score (1-10)");
  const [expBaseScore, setExpBaseScore] = useState(5);
  const [selectedConfounders, setSelectedConfounders] = useState<string[]>([]);

  const [obsExpId, setObsExpId] = useState("");
  const [obsPhase, setObsPhase] = useState<"mid_check" | "post_outcome">("post_outcome");
  const [obsScore, setObsScore] = useState(8);
  const [obsNotes, setObsNotes] = useState("");
  const [obsConfounder, setObsConfounder] = useState("");

  const [evDomain, setEvDomain] = useState<"behavior" | "nutrition" | "health" | "training" | "social" | "environment">("nutrition");
  const [evSummary, setEvSummary] = useState("");
  const [relFromId, setRelFromId] = useState("");
  const [relToId, setRelToId] = useState("");
  const [relType, setRelType] = useState<"precedes" | "triggers" | "confounds" | "supports" | "contradicts">("triggers");
  const [reviseNodeId, setReviseNodeId] = useState<string | null>(null);
  const [reviseText, setReviseText] = useState("");

  const [socialMode, setSocialMode] = useState<"custom" | "owned" | "adoptable">("custom");
  const [selectedOwnedPetBId, setSelectedOwnedPetBId] = useState("");
  const [adoptDogs, setAdoptDogs] = useState<Array<{ id: string; nameAr: string; breedAr: string; ageAr: string }>>([]);
  const [selectedAdoptDogId, setSelectedAdoptDogId] = useState("");
  const [otherName, setOtherName] = useState("Luna");
  const [otherBreed, setOtherBreed] = useState("Labrador");
  const [otherWeight, setOtherWeight] = useState(22);
  const [otherAgeMonths, setOtherAgeMonths] = useState(20);
  const [hasKids, setHasKids] = useState(true);
  const [tightIndoorSpace, setTightIndoorSpace] = useState(false);
  const [socialReport, setSocialReport] = useState<{
    compatibilityScore: number;
    riskTier: string;
    evidenceDriversAr: string[];
    gradualIntroPlanDays: string[];
  } | null>(null);

  const [msg, setMsg] = useState<string | null>(null);

  const [foodNameAr, setFoodNameAr] = useState("Salmon & Brown Rice Kibble");
  const [foodIngredients, setFoodIngredients] = useState("Dehydrated salmon, brown rice, fish oil, sweet potato");
  const [foodKcal, setFoodKcal] = useState(375);
  const [foodTolerance, setFoodTolerance] = useState<"evaluate_only" | "well_tolerated" | "mild_upset" | "rejected_or_allergic">("well_tolerated");
  const [foodEval, setFoodEval] = useState<{
    safetyGrade: string;
    dailyCaloriesMer: number;
    recommendedDailyGrams: number;
    flaggedHazardsAr: string[];
    allergyConflictsAr: string[];
    summaryAr: string;
  } | null>(null);
  const [transitionStage, setTransitionStage] = useState<LifeTransitionStage>("heat_summer");
  const [researchStats, setResearchStats] = useState<{
    minCohortSampleSize?: number;
    aggregateBelowThreshold?: boolean;
    exploratoryNoticeAr?: string;
    exploratoryNoticeEn?: string;
    totalConsentingDogs: number | null;
    totalConsentingExperiments: number | null;
    validatedOutcomesCount: number | null;
    confoundedExcludedCount: number | null;
    categoryInsights: Array<{
      category: string;
      sampleSize: number | null;
      suppressedForPrivacy?: boolean;
      minSampleRequired?: number;
      cleanSuccessRatePct: number | null;
      avgDeltaScore: number | null;
    }>;
  } | null>(null);

  async function loadIntelligence() {
    if (!petId) return;
    const [evRes, adRes, netRes] = await Promise.all([
      fetch(`/api/intelligence/evidence?petId=${encodeURIComponent(petId)}`),
      fetch("/api/marketplace/adoption").catch(() => null),
      fetch("/api/intelligence/research").catch(() => null)
    ]);

    if (adRes?.ok) {
      const adJson = await adRes.json();
      setAdoptDogs(adJson.dogs || []);
      if (adJson.dogs?.[0] && !selectedAdoptDogId) setSelectedAdoptDogId(adJson.dogs[0].id);
    }
    if (netRes?.ok) setResearchStats(await netRes.json());

    if (!evRes.ok) return;
    const data = await evRes.json();
    if (data.baseline) {
      setBaseline(data.baseline);
      setEditWeight(data.baseline.baselineWeightKg);
      setEditActivity(data.baseline.baselineActivityMin);
      setEditThreshold(data.baseline.socialThresholdMeters);
      setEditDigestion(data.baseline.digestionBaseline);
    }
    setNodes(data.nodes || []);
    setRelations(data.relations || []);
    setCounts(data.countsByTier || { observed: 0, inferred: 0, validated: 0 });
    setExperiments(data.experiments || []);
    setObservations(data.observations || []);
    setAssessments(data.assessments || []);
    setCohortPriors(data.cohortPriors || []);
    setPredictiveAlerts(data.predictiveAlerts || []);

    if (data.experiments?.[0] && !obsExpId) setObsExpId(data.experiments[0].id);
    if (data.nodes?.length >= 2) {
      setRelFromId((prev) => prev || data.nodes[0].id);
      setRelToId((prev) => prev || data.nodes[1].id);
    }
  }

  useEffect(() => {
    setObsExpId("");
    const otherOwned = allPets.find((p) => p.id !== petId);
    if (otherOwned) setSelectedOwnedPetBId(otherOwned.id);
    loadIntelligence();
  }, [petId]);

  async function startExperiment(e: React.FormEvent, prior?: CohortPriorItem) {
    e.preventDefault();
    setMsg(null);
    const payload = prior
      ? {
          petId,
          category: prior.category,
          titleAr: bi(lang, `تجربة من نمط مجموعة متقاربة (${prior.improvedRatePct}%)`, `Cohort Pattern Test (${prior.improvedRatePct}%)`),
          hypothesisAr: bi(lang, "اختبار استجابة كلبنا الفردي لتدخل أظهر نجاحاً لدى كلاب متقاربة بموافقة بحثية.", "Testing individual response to an anonymized cohort prior."),
          interventionAr: prior.suggestedInterventionAr,
          baselineMetricLabelAr: bi(lang, "درجة التحسن الملاحظة (1-10)", "Observed Score (1-10)"),
          baselineScore1To10: 5,
          cohortPriorRef: prior.cohortPriorRef
        }
      : {
          petId,
          category: expCategory,
          titleAr: expTitle,
          hypothesisAr: expHypothesis,
          interventionAr: expIntervention,
          baselineMetricLabelAr: expMetricLabel,
          baselineScore1To10: expBaseScore,
          confounders: selectedConfounders
        };

    const res = await fetch("/api/intelligence/experiments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const j = await res.json();
    if (!res.ok) { setMsg(j.error); return; }
    setExpTitle(""); setExpHypothesis(""); setExpIntervention(""); setSelectedConfounders([]);
    setObsExpId(j.experiment.id);
    setMsg(bi(lang, "تم بدء التجربة وتسجيل خط الأساس (Baseline Pre) بنجاح.", "Experiment started with Pre-Baseline saved."));
    loadIntelligence();
  }

  async function recordMeasurement(e: React.FormEvent) {
    e.preventDefault();
    if (!obsExpId) return;
    setMsg(null);
    const res = await fetch("/api/intelligence/experiments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        experimentId: obsExpId,
        phase: obsPhase,
        metricLabelAr: "Lab Follow-Up Metric",
        scoreScale1To10: obsScore,
        notesAr: obsNotes,
        extraConfounders: obsConfounder ? [obsConfounder] : [],
        finalizeAssessment: obsPhase === "post_outcome"
      })
    });
    const j = await res.json();
    if (!res.ok) { setMsg(j.error); return; }
    setObsNotes(""); setObsConfounder("");
    setMsg(
      j.assessment
        ? `${bi(lang, "تقييم النتيجة", "Outcome Assessment")} (${j.assessment.outcomeStatus} · ${j.assessment.causalConfidence}): ${j.assessment.summaryAr}`
        : bi(lang, "تم تسجيل قياس المتابعة.", "Follow-up measurement recorded.")
    );
    loadIntelligence();
  }

  async function submitObservationNode(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/intelligence/evidence", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ petId, domain: evDomain, summaryAr: evSummary })
    });
    if (res.ok) {
      setEvSummary("");
      setMsg(bi(lang, "تمت إضافة الدليل بطبقة المرصود بالملاحظة (Observed).", "Observation added as Observed node."));
      loadIntelligence();
    }
  }

  async function linkNodesRelation(e: React.FormEvent) {
    e.preventDefault();
    if (!relFromId || !relToId || relFromId === relToId) return;
    const fromNode = nodes.find((n) => n.id === relFromId);
    const toNode = nodes.find((n) => n.id === relToId);
    if (!fromNode || !toNode) return;
    const res = await fetch("/api/intelligence/evidence", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        petId,
        domain: toNode.domain,
        summaryAr: `${bi(lang, "ربط علاقة", "Linked relation")} (${relType}): ${fromNode.summaryAr.slice(0, 30)} → ${toNode.summaryAr.slice(0, 30)}`,
        relatedNodeId: fromNode.id,
        relationType: relType
      })
    });
    if (res.ok) {
      setMsg(bi(lang, "تم تسجيل العلاقة السببية/الارتباطية في شبكة الأدلة.", "Causal relation added to Evidence Graph."));
      loadIntelligence();
    }
  }

  async function submitRevision(e: React.FormEvent) {
    e.preventDefault();
    if (!reviseNodeId || reviseText.trim().length < 4) return;
    const res = await fetch("/api/intelligence/evidence", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ petId, mode: "revise", previousNodeId: reviseNodeId, summaryAr: reviseText })
    });
    if (res.ok) {
      setReviseNodeId(null);
      setReviseText("");
      setMsg(bi(lang, "تم إنشاء مراجعة جديدة للدليل مع حفظ النسخة السابقة للأرشفة.", "Append-only node revision saved; prior version preserved."));
      loadIntelligence();
    }
  }

  async function saveBaseline(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/intelligence/evidence", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        petId,
        baselineWeightKg: Number(editWeight),
        baselineActivityMin: Number(editActivity),
        socialThresholdMeters: Number(editThreshold),
        digestionBaseline: editDigestion
      })
    });
    if (res.ok) {
      setMsg(bi(lang, "تم تحديث خط الأساس الطبيعي للكلب بنجاح.", "Baseline profile updated."));
      loadIntelligence();
    }
  }

  async function toggleResearchConsent() {
    if (!baseline) return;
    await fetch("/api/intelligence/evidence", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ petId, researchConsent: !baseline.researchConsent })
    });
    loadIntelligence();
  }

  async function runSocialCheck(launchExperiment: boolean) {
    const bodyPayload: Record<string, unknown> = { petAId: petId, hasKids, tightIndoorSpace, launchExperiment };
    if (socialMode === "owned" && selectedOwnedPetBId) {
      bodyPayload.petBId = selectedOwnedPetBId;
    } else if (socialMode === "adoptable" && selectedAdoptDogId) {
      bodyPayload.adoptableDogId = selectedAdoptDogId;
    } else {
      bodyPayload.customDogB = { name: otherName, breedLabel: otherBreed, weightKg: Number(otherWeight), ageMonths: Number(otherAgeMonths), socialThresholdMeters: 5 };
    }

    const res = await fetch("/api/intelligence/social", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(bodyPayload)
    });
    const j = await res.json();
    if (res.ok) {
      setSocialReport(j.report);
      if (j.createdExperiment) {
        setMsg(bi(lang, "تم إنشاء تجربة تعارف متدرجة في مختبر السبب والنتيجة.", "Gradual social intro experiment launched."));
        loadIntelligence();
      }
    } else {
      setMsg(j.error || bi(lang, "تعذر حساب التوافق.", "Compatibility check failed."));
    }
  }

  const tierStyle = {
    observed: "bg-sky-100 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300",
    inferred: "bg-purple-100 text-purple-800 dark:bg-purple-950/50 dark:text-purple-300",
    validated: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
  };

  const tierLabel = {
    observed: bi(lang, "Observed (ملاحظة مسجلة)", "Observed (Recorded)"),
    inferred: bi(lang, "Inferred (استنتاج AI)", "Inferred (AI Guess)"),
    validated: bi(lang, "Validated (نتيجة موثقة)", "Validated (Verified)")
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-base font-black flex items-center gap-2">
            <FlaskConical className="w-5 h-5 text-amber-500" />
            <span>{bi(lang, `نواة الذكاء السببي ومختبر السبب والنتيجة — ${petName}`, `Intelligence Core & Causal Lab — ${petName}`)}</span>
          </h4>
          <p className="text-[11px] text-slate-500">
            {bi(
              lang,
              "تمييز صارم بين الملاحظة (Observed) واستنتاج AI (Inferred) والنتائج الموثقة خالية التداخل (Validated).",
              "Strict separation between Observed facts, Inferred AI guesses, and Confound-free Validated outcomes."
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
          <span className="px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300">Observed: {counts.observed}</span>
          <span className="px-2.5 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300">Inferred AI: {counts.inferred}</span>
          <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300">Validated: {counts.validated}</span>
        </div>
      </div>

      {predictiveAlerts.length > 0 && (
        <div className="space-y-2">
          {predictiveAlerts.map((al) => (
            <div key={al.id} className={`p-3 rounded-2xl border text-xs flex flex-wrap items-center justify-between gap-2 ${al.severity === "attention" ? "bg-rose-50 dark:bg-rose-950/30 border-rose-300 text-rose-800 dark:text-rose-200" : "bg-sky-50 dark:bg-sky-950/30 border-sky-200 text-sky-800 dark:text-sky-200"}`}>
              <div>
                <strong className="block">{al.titleAr} {bi(lang, "(مراقبة مبكرة غير تشخيصية)", "(Non-Diagnostic Early Alert)")}</strong>
                <span className="text-[11px]">{al.detailAr} — {al.suggestedActionAr}</span>
              </div>
              <button onClick={() => setLabTab("experiments")} className="px-3 py-1 rounded-lg bg-white dark:bg-slate-900 border border-current text-[11px] font-bold shrink-0">
                {bi(lang, "فتح تجربة متابعة", "Start Experiment")}
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2 text-xs font-bold">
        <button onClick={() => setLabTab("experiments")} className={`px-3 py-2 rounded-xl flex items-center gap-1.5 ${labTab === "experiments" ? "bg-amber-500 text-white" : "bg-slate-100 dark:bg-slate-800"}`}>
          <FlaskConical className="w-3.5 h-3.5" /> {bi(lang, "مختبر التجارب", "Care Experiments")}
        </button>
        <button onClick={() => setLabTab("food_transitions")} className={`px-3 py-2 rounded-xl flex items-center gap-1.5 ${labTab === "food_transitions" ? "bg-amber-500 text-white" : "bg-slate-100 dark:bg-slate-800"}`}>
          <Utensils className="w-3.5 h-3.5" /> {bi(lang, "الغذاء والانتقالات والأبحاث", "Food, Transitions & Research")}
        </button>
        <button onClick={() => setLabTab("replay")} className={`px-3 py-2 rounded-xl flex items-center gap-1.5 ${labTab === "replay" ? "bg-amber-500 text-white" : "bg-slate-100 dark:bg-slate-800"}`}>
          <TrendingUp className="w-3.5 h-3.5" /> {bi(lang, "استعراض التقدم (Replay)", "Behavioral Replay")}
        </button>
        <button onClick={() => setLabTab("evidence")} className={`px-3 py-2 rounded-xl flex items-center gap-1.5 ${labTab === "evidence" ? "bg-amber-500 text-white" : "bg-slate-100 dark:bg-slate-800"}`}>
          <GitBranch className="w-3.5 h-3.5" /> {bi(lang, `شبكة الأدلة والعلاقات (${nodes.length})`, `Evidence Graph (${nodes.length})`)}
        </button>
        <button onClick={() => setLabTab("social")} className={`px-3 py-2 rounded-xl flex items-center gap-1.5 ${labTab === "social" ? "bg-amber-500 text-white" : "bg-slate-100 dark:bg-slate-800"}`}>
          <HeartHandshake className="w-3.5 h-3.5" /> {bi(lang, "التوافق والتبني الذكي", "Social & Adoption Fit")}
        </button>
        <button onClick={() => setLabTab("baseline")} className={`px-3 py-2 rounded-xl flex items-center gap-1.5 ${labTab === "baseline" ? "bg-amber-500 text-white" : "bg-slate-100 dark:bg-slate-800"}`}>
          <Scale className="w-3.5 h-3.5" /> {bi(lang, "خط الأساس والموافقة البحثية", "Baseline & Consent")}
        </button>
      </div>

      {msg && <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 text-xs font-bold text-amber-800 dark:text-amber-200">{msg}</div>}

      {labTab === "experiments" && (
        <div className="space-y-5 text-xs">
          {cohortPriors.length > 0 && (
            <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900 space-y-2">
              <strong className="text-indigo-800 dark:text-indigo-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" /> {bi(lang, "مقترحات التعلم من كلاب متقاربة (Cross-Dog Cohort Priors)", "Cross-Dog Cohort Priors (Anonymized)")}
              </strong>
              <p className="text-[11px] text-indigo-700/80 dark:text-indigo-300/80">
                {bi(lang, cohortPriors[0].cautionAr, "Anonymized statistical pattern from consenting similar dogs; suggested strictly as an independent experiment.")}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {cohortPriors.map((cp) => (
                  <div key={cp.cohortPriorRef} className="p-3 rounded-xl bg-white dark:bg-slate-900 flex items-center justify-between gap-2">
                    <div>
                      <strong className="block text-emerald-700 dark:text-emerald-400">
                        {bi(lang, `نسبة تحسن ${cp.improvedRatePct}% (عينة ${cp.sampleSize})`, `${cp.improvedRatePct}% Improvement Rate (n=${cp.sampleSize})`)}
                      </strong>
                      <span className="text-[11px] text-slate-500">{cp.suggestedInterventionAr}</span>
                    </div>
                    <button onClick={(e) => startExperiment(e, cp)} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-bold shrink-0">
                      {bi(lang, `اختبرها على ${petName}`, `Test on ${petName}`)}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <form onSubmit={(e) => startExperiment(e)} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 space-y-2.5 border border-slate-200 dark:border-slate-700">
              <strong className="block font-black flex items-center gap-1.5"><PlusCircle className="w-4 h-4 text-amber-500" /> {bi(lang, "بدء تجربة رعاية أو تغذية مقاسة", "Start Measured Care Experiment")}</strong>
              <select value={expCategory} onChange={(e) => setExpCategory(e.target.value as typeof expCategory)} className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold">
                <option value="food_change">{bi(lang, "تجربة استجابة غذائية (Food Response)", "Food Response Change")}</option>
                <option value="behavior_desensitization">{bi(lang, "تخفيف حساسية وتوتر سلوكي", "Behavior Desensitization")}</option>
                <option value="training_protocol">{bi(lang, "بروتوكول تدريب وطاعة", "Training Protocol")}</option>
                <option value="environment_shift">{bi(lang, "تعديل البيئة المحيطة والحرارة", "Environment / Heat Shift")}</option>
              </select>
              <input value={expTitle} onChange={(e) => setExpTitle(e.target.value)} placeholder={bi(lang, "عنوان التجربة...", "Experiment title (e.g. Salmon switch 14d)")} required className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
              <input value={expHypothesis} onChange={(e) => setExpHypothesis(e.target.value)} placeholder={bi(lang, "الفرضية (ما الذي نريد اختباره؟)", "Hypothesis (what are we testing?)")} required className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
              <input value={expIntervention} onChange={(e) => setExpIntervention(e.target.value)} placeholder={bi(lang, "الإجراء العملي المحدد", "Exact intervention steps")} required className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
              <div className="grid grid-cols-3 gap-2 items-center">
                <input value={expMetricLabel} onChange={(e) => setExpMetricLabel(e.target.value)} placeholder={bi(lang, "اسم المؤشر", "Metric label")} className="col-span-2 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
                <input type="number" min={1} max={10} value={expBaseScore} onChange={(e) => setExpBaseScore(Number(e.target.value))} title="Pre score (1-10)" className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold text-center" />
              </div>
              <div>
                <span className="text-[11px] font-bold text-slate-500 block mb-1">{bi(lang, "عوامل متداخلة حالية (لمنع خلط الارتباط بالسببية):", "Active Confounding Factors (Correlation Guard):")}</span>
                <div className="flex flex-wrap gap-1.5">
                  {CONFOUNDER_OPTIONS.map((c) => {
                    const label = bi(lang, c.ar, c.en);
                    const active = selectedConfounders.includes(label);
                    return (
                      <button
                        type="button"
                        key={c.en}
                        onClick={() => setSelectedConfounders((prev) => active ? prev.filter((x) => x !== label) : [...prev, label])}
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${active ? "bg-rose-600 text-white border-rose-600" : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700"}`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <button type="submit" className="w-full py-2.5 rounded-xl bg-amber-500 text-white font-bold">{bi(lang, "بدء التجربة وحفظ خط الأساس", "Start Experiment & Log Pre-Baseline")}</button>
            </form>

            <form onSubmit={recordMeasurement} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 space-y-2.5 border border-slate-200 dark:border-slate-700">
              <strong className="block font-black">{bi(lang, "قياس النتيجة بعد التدخل وتقييم السببية", "Post-Intervention Check & Causality Assessment")}</strong>
              <select value={obsExpId} onChange={(e) => setObsExpId(e.target.value)} className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold" required>
                {experiments.length === 0 && <option value="">{bi(lang, "أنشئ تجربة أولاً", "Create an experiment first")}</option>}
                {experiments.map((ex) => <option key={ex.id} value={ex.id}>{ex.titleAr} ({ex.status})</option>)}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <select value={obsPhase} onChange={(e) => setObsPhase(e.target.value as typeof obsPhase)} className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold">
                  <option value="mid_check">{bi(lang, "قياس منتصف المدة", "Mid Check")}</option>
                  <option value="post_outcome">{bi(lang, "قياس النتيجة البعدي + التقييم", "Post Outcome & Assess")}</option>
                </select>
                <input type="number" min={1} max={10} value={obsScore} onChange={(e) => setObsScore(Number(e.target.value))} placeholder={bi(lang, "الدرجة بعد التدخل (1-10)", "Post score (1-10)")} className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold" />
              </div>
              <input value={obsNotes} onChange={(e) => setObsNotes(e.target.value)} placeholder={bi(lang, "ملاحظة موضوعية عما حدث بعد التدخل...", "Objective post-intervention notes...")} required className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
              <input value={obsConfounder} onChange={(e) => setObsConfounder(e.target.value)} placeholder={bi(lang, "هل حدث عامل متداخل؟ (اختياري)", "Any confounder occurred? (optional)")} className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
              <button type="submit" disabled={!obsExpId} className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-bold disabled:opacity-40">{bi(lang, "تسجيل القياس وحساب الثقة السببية", "Record Score & Assess Causality")}</button>
              <p className="text-[10px] text-slate-500">{bi(lang, "ملاحظة علمية: يتطلب النظام قياسين بعديين متسقين دون عوامل متداخلة للترقية إلى Validated.", "Scientific rule: Requires >=2 consistent post checks without confounders (or vet sign-off) to promote to Validated.")}</p>
            </form>
          </div>

          {assessments.length > 0 && (
            <div className="space-y-2">
              <strong className="block">{bi(lang, "سجل نتائج التجارب المقاسة:", "Measured Experiment Outcomes:")}</strong>
              {assessments.map((a) => (
                <div key={a.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 flex flex-wrap justify-between items-center gap-2 border border-slate-200 dark:border-slate-700">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${a.promotedTier === "validated" ? tierStyle.validated : tierStyle.observed}`}>
                        {a.promotedTier === "validated"
                          ? bi(lang, "موثق علمياً (Validated)", "Validated")
                          : a.causalConfidence === "low_confounded"
                            ? bi(lang, "مقترن بعوامل متداخلة (ارتباط فقط)", "Confounded (Correlation Only)")
                            : bi(lang, "مرصود أولياً (يحتاج تأكيداً إضافياً)", "Observed (Needs Repeat Check)")}
                      </span>
                      <strong>Δ {a.deltaScore >= 0 ? `+${a.deltaScore}` : a.deltaScore}</strong>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 mt-1">{a.summaryAr}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {labTab === "food_transitions" && (
        <div className="space-y-5 text-xs">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-2.5">
              <strong className="block font-black flex items-center gap-1.5"><Utensils className="w-4 h-4 text-amber-500" /> {bi(lang, "مختبر ذكاء الغذاء وتاريخ الاستجابة (Food Response)", "Dog Food Intelligence & Response History")}</strong>
              <input value={foodNameAr} onChange={(e) => setFoodNameAr(e.target.value)} placeholder={bi(lang, "اسم الوجبة أو الدراي فود...", "Food or kibble name...")} className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
              <textarea rows={2} value={foodIngredients} onChange={(e) => setFoodIngredients(e.target.value)} placeholder={bi(lang, "المكونات (لفحص السموم والحساسية المسجلة لكلبك)...", "Ingredients list (checked vs toxins & dog allergies)...")} className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
              <div className="grid grid-cols-2 gap-2">
                <input type="number" value={foodKcal} onChange={(e) => setFoodKcal(Number(e.target.value))} placeholder="kcal/100g" className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold" />
                <select value={foodTolerance} onChange={(e) => setFoodTolerance(e.target.value as typeof foodTolerance)} className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold">
                  <option value="well_tolerated">{bi(lang, "استجابة ممتازة (بدون اضطراب)", "Well Tolerated")}</option>
                  <option value="mild_upset">{bi(lang, "اضطراب أو غازات خفيفة", "Mild GI Upset / Gas")}</option>
                  <option value="rejected_or_allergic">{bi(lang, "رفض أو تفاعل تحسسي", "Rejected / Allergic Flare")}</option>
                  <option value="evaluate_only">{bi(lang, "فحص مكونات فقط", "Evaluate Ingredients Only")}</option>
                </select>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const res = await fetch("/api/intelligence/research", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      petId,
                      foodNameAr,
                      ingredientsText: foodIngredients,
                      kcalPer100g: Number(foodKcal),
                      toleranceOutcome: foodTolerance,
                      logToHistory: foodTolerance !== "evaluate_only"
                    })
                  });
                  const j = await res.json();
                  if (res.ok) {
                    setFoodEval(j.evaluation);
                    if (j.loggedNodeId) {
                      setMsg(bi(lang, "تم تسجيل الاستجابة الغذائية في شبكة أدلة كلبي.", "Food tolerance saved to Digital Twin Evidence Graph."));
                      loadIntelligence();
                    }
                  }
                }}
                className="w-full py-2 rounded-xl bg-amber-500 text-white font-bold"
              >
                {bi(lang, "فحص المكونات وتسجيل الاستجابة", "Check Ingredients & Log Tolerance")}
              </button>
              {foodEval && (
                <div className={`p-3 rounded-xl border ${foodEval.safetyGrade === "suitable" ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-rose-50 border-rose-300 text-rose-800"}`}>
                  <strong className="block">{foodEval.summaryAr}</strong>
                  {foodEval.allergyConflictsAr.map((c, i) => <span key={i} className="block text-[11px] font-bold mt-1">{c}</span>)}
                </div>
              )}
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-2.5">
              <strong className="block font-black flex items-center gap-1.5"><Compass className="w-4 h-4 text-sky-500" /> {bi(lang, "مساعد الانتقالات الحياتية (Life Transitions)", "Life Transition Intelligence")}</strong>
              <select value={transitionStage} onChange={(e) => setTransitionStage(e.target.value as LifeTransitionStage)} className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold">
                <option value="heat_summer">{bi(lang, "ذروة الصيف وحماية الكفوف والحرارة", "Peak Summer Heat Protection")}</option>
                <option value="puppy_to_teen">{bi(lang, "انتقال الجرو إلى المراهقة", "Puppy to Adolescent Transition")}</option>
                <option value="new_home">{bi(lang, "الانتقال إلى منزل جديد", "Moving to a New Home")}</option>
                <option value="new_baby">{bi(lang, "التهيئة لقدوم طفل في المنزل", "Preparing for a New Baby")}</option>
                <option value="senior_care">{bi(lang, "تكييف رعاية الكلب كبير السن", "Senior Dog Adaptation")}</option>
              </select>
              {(() => {
                const plan = buildLifeTransitionPlan(transitionStage, petName, baseline?.baselineWeightKg || 20);
                return (
                  <div className="space-y-2">
                    <strong className="block text-amber-600">{plan.titleAr} ({plan.durationDays} {bi(lang, "يوماً", "days")})</strong>
                    <p className="text-[11px] text-slate-500">{plan.hypothesisAr}</p>
                    <div className="space-y-1">
                      {plan.stepsAr.map((st, idx) => <p key={idx} className="text-[11px]">• {st}</p>)}
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch("/api/intelligence/experiments", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            petId,
                            category: "environment_shift",
                            titleAr: plan.titleAr,
                            hypothesisAr: plan.hypothesisAr,
                            interventionAr: plan.interventionAr,
                            baselineMetricLabelAr: bi(lang, "درجة التكيّف والاستقرار (1-10)", "Adaptation Stability (1-10)"),
                            baselineScore1To10: 5,
                            durationDays: plan.durationDays
                          })
                        });
                        if (res.ok) {
                          setMsg(bi(lang, "تم إطلاق خطة الانتقال كتجربة مقاسة في المختبر!", "Transition plan activated as tracked experiment!"));
                          loadIntelligence();
                        }
                      }}
                      className="w-full py-2 rounded-xl bg-sky-600 text-white font-bold"
                    >
                      {bi(lang, "تفعيل الخطة كتجربة متابعة مقاسة", "Launch Plan as Tracked Experiment")}
                    </button>
                  </div>
                );
              })()}
            </div>
          </div>

          {researchStats && (
            <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900 space-y-2">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <strong className="text-indigo-800 dark:text-indigo-300 font-black">
                  {bi(lang, "شبكة أبحاث Canineverse المجهولة الهوية (مؤشرات استكشافية)", "Canineverse Anonymized Research Network (Exploratory)")}
                </strong>
                <span className="text-[11px] font-bold">
                  {researchStats.aggregateBelowThreshold
                    ? bi(
                        lang,
                        `مجموعات دون الحد الإحصائي الأدنى (n >= ${researchStats.minCohortSampleSize ?? 5}) — النسب محجوبة لحماية الخصوصية`,
                        `Cohort below privacy threshold (n >= ${researchStats.minCohortSampleSize ?? 5}) — rates suppressed`
                      )
                    : bi(
                        lang,
                        `كلاب متطوعة: ${researchStats.totalConsentingDogs} · تجارب: ${researchStats.totalConsentingExperiments} · نتائج موثقة: ${researchStats.validatedOutcomesCount}`,
                        `Consenting Dogs: ${researchStats.totalConsentingDogs} · Experiments: ${researchStats.totalConsentingExperiments} · Validated Outcomes: ${researchStats.validatedOutcomesCount}`
                      )}
                </span>
              </div>
              <p className="text-[11px] text-indigo-700/80 dark:text-indigo-200/80">
                {bi(
                  lang,
                  researchStats.exploratoryNoticeAr || "بيانات استكشافية تطوعية وليست دليلاً سريرياً.",
                  researchStats.exploratoryNoticeEn || "Exploratory opt-in metrics only — NOT clinical evidence."
                )}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {researchStats.categoryInsights.map((ci) => (
                  <div key={ci.category} className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-indigo-100 dark:border-slate-700">
                    <strong className="block font-jakarta">{ci.category}</strong>
                    {ci.suppressedForPrivacy || ci.cleanSuccessRatePct === null ? (
                      <span className="text-[11px] text-slate-500 font-semibold">
                        {bi(lang, `محجوب (< ${ci.minSampleRequired ?? 5} عينات) لحماية الخصوصية ومنع التعميم`, `Suppressed (< ${ci.minSampleRequired ?? 5} samples) for privacy & validity`)}
                      </span>
                    ) : (
                      <span className="text-[11px] text-emerald-600 font-bold">
                        {bi(lang, `مؤشر تحسن استكشافي: ${ci.cleanSuccessRatePct}%`, `Exploratory Clean Rate: ${ci.cleanSuccessRatePct}%`)} (Δ {ci.avgDeltaScore !== null && ci.avgDeltaScore >= 0 ? `+${ci.avgDeltaScore}` : ci.avgDeltaScore}) · n={ci.sampleSize}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {labTab === "replay" && (
        <div className="space-y-4 text-xs">
          <p className="text-slate-500">{bi(lang, "تتبع تطور الحالة قبل وبعد التدخل عبر الزمن (Behavioral & Food Response Replay):", "Longitudinal score trajectory before, during, and after interventions:")}</p>
          {experiments.map((exp) => {
            const expObs = observations.filter((o) => o.experimentId === exp.id).slice().reverse();
            return (
              <div key={exp.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex flex-wrap justify-between gap-2">
                  <strong className="text-sm font-black">{exp.titleAr}</strong>
                  <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold">{exp.category} · {exp.status}</span>
                </div>
                <p className="text-slate-500">{exp.hypothesisAr} | {exp.interventionAr}</p>
                {expObs.length > 0 && (
                  <div className="space-y-2 pt-2">
                    {expObs.map((o) => (
                      <div key={o.id} className="flex items-center gap-3">
                        <span className="w-24 shrink-0 font-bold text-[11px]">
                          {o.phase === "baseline_pre" ? bi(lang, "قبل التدخل", "Pre-Baseline") : o.phase === "mid_check" ? bi(lang, "منتصف المدة", "Mid Check") : bi(lang, "بعد التدخل", "Post Outcome")}
                        </span>
                        <div className="flex-1 h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div className="h-full bg-amber-500" style={{ width: `${o.scoreScale1To10 * 10}%` }} />
                        </div>
                        <span className="w-10 text-center font-black font-jakarta">{o.scoreScale1To10}/10</span>
                        <span className="text-[11px] text-slate-400 truncate max-w-[180px]">{o.notesAr}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {labTab === "evidence" && (
        <div className="space-y-4 text-xs">
          <form onSubmit={submitObservationNode} className="flex flex-wrap gap-2">
            <select value={evDomain} onChange={(e) => setEvDomain(e.target.value as typeof evDomain)} className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold">
              <option value="behavior">{bi(lang, "سلوك", "Behavior")}</option>
              <option value="nutrition">{bi(lang, "تغذية وهضم", "Nutrition & GI")}</option>
              <option value="environment">{bi(lang, "بيئة ومحيط", "Environment")}</option>
              <option value="social">{bi(lang, "تفاعل اجتماعي", "Social")}</option>
            </select>
            <input value={evSummary} onChange={(e) => setEvSummary(e.target.value)} placeholder={bi(lang, "سجّل ملاحظة فعلية محددة بالسياق...", "Record contextual factual observation...")} required minLength={4} className="flex-1 min-w-[200px] p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
            <button type="submit" className="px-4 py-2 rounded-xl bg-sky-600 text-white font-bold">{bi(lang, "إضافة كـ Observed", "Add Observed Node")}</button>
          </form>

          {nodes.length >= 2 && (
            <form onSubmit={linkNodesRelation} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex flex-wrap gap-2 items-center">
              <strong className="text-[11px] shrink-0">{bi(lang, "ربط علاقة في الرسم البياني:", "Link Graph Edge:")}</strong>
              <select value={relFromId} onChange={(e) => setRelFromId(e.target.value)} className="max-w-[170px] p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                {nodes.map((n) => <option key={n.id} value={n.id}>{n.summaryAr.slice(0, 30)}...</option>)}
              </select>
              <select value={relType} onChange={(e) => setRelType(e.target.value as typeof relType)} className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold">
                <option value="triggers">triggers</option>
                <option value="precedes">precedes</option>
                <option value="confounds">confounds</option>
                <option value="supports">supports</option>
                <option value="contradicts">contradicts</option>
              </select>
              <select value={relToId} onChange={(e) => setRelToId(e.target.value)} className="max-w-[170px] p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                {nodes.map((n) => <option key={n.id} value={n.id}>{n.summaryAr.slice(0, 30)}...</option>)}
              </select>
              <button type="submit" className="px-3 py-1.5 rounded-lg bg-amber-500 text-white font-bold">{bi(lang, "ربط العقدتين", "Link Edge")}</button>
            </form>
          )}

          {relations.length > 0 && (
            <div className="space-y-1.5">
              <strong className="text-[11px] text-slate-400">{bi(lang, `العلاقات المرصودة بين الأدلة (${relations.length}):`, `Observed Graph Relations (${relations.length}):`)}</strong>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {relations.slice(0, 6).map((rel) => {
                  const fromN = nodes.find((n) => n.id === rel.fromNodeId);
                  const toN = nodes.find((n) => n.id === rel.toNodeId);
                  return (
                    <div key={rel.id} className="p-2.5 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 text-[11px]">
                      <span>{fromN ? fromN.summaryAr.slice(0, 28) : rel.fromNodeId}</span>
                      <strong className="mx-1.5 px-1.5 py-0.5 rounded bg-amber-500 text-white">{rel.relationType}</strong>
                      <span>{toN ? toN.summaryAr.slice(0, 28) : rel.toNodeId}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {reviseNodeId && (
            <form onSubmit={submitRevision} className="p-3 rounded-2xl bg-sky-50 dark:bg-sky-950/30 border border-sky-300 flex gap-2">
              <input value={reviseText} onChange={(e) => setReviseText(e.target.value)} placeholder={bi(lang, "نص المراجعة المحدّثة...", "Updated revision summary (history preserved)...")} required minLength={4} className="flex-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
              <button type="submit" className="px-3 py-2 rounded-xl bg-sky-600 text-white font-bold">{bi(lang, "حفظ كمراجعة جديدة", "Save Revision")}</button>
              <button type="button" onClick={() => setReviseNodeId(null)} className="px-3 py-2 rounded-xl border border-slate-300 font-bold">{bi(lang, "إلغاء", "Cancel")}</button>
            </form>
          )}

          <div className="space-y-2 max-h-72 overflow-y-auto">
            {nodes.map((n) => (
              <div key={n.id} className={`p-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-1 ${n.supersededByNodeId ? "opacity-60" : ""}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${tierStyle[n.epistemicTier]}`}>
                      {tierLabel[n.epistemicTier]}
                    </span>
                    <span className="text-[10px] font-bold text-amber-600">{n.domain} · {n.sourceType}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {!n.supersededByNodeId && (
                      <button type="button" onClick={() => { setReviseNodeId(n.id); setReviseText(n.summaryAr); }} className="text-[10px] text-sky-600 font-bold flex items-center gap-1 hover:underline">
                        <RotateCw className="w-3 h-3" /> {bi(lang, "مراجعة", "Revise")}
                      </button>
                    )}
                    <span className="text-[10px] text-slate-400 font-jakarta">Rev {n.revisionNumber} · {n.confidencePct}% · {n.createdAt.slice(0, 10)}</span>
                  </div>
                </div>
                <p className="font-semibold text-slate-700 dark:text-slate-200">{n.summaryAr}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {labTab === "social" && (
        <div className="space-y-4 text-xs">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setSocialMode("custom")} className={`px-3 py-1.5 rounded-xl font-bold ${socialMode === "custom" ? "bg-slate-900 text-white dark:bg-amber-500" : "bg-slate-100 dark:bg-slate-800"}`}>{bi(lang, "كلب جديد مخصص", "Custom Dog")}</button>
            <button type="button" onClick={() => setSocialMode("adoptable")} className={`px-3 py-1.5 rounded-xl font-bold ${socialMode === "adoptable" ? "bg-slate-900 text-white dark:bg-amber-500" : "bg-slate-100 dark:bg-slate-800"}`}>{bi(lang, "كلب متاح للتبني (Adoption Fit)", "Shelter Dog (Adoption Fit)")}</button>
            {allPets.length > 1 && (
              <button type="button" onClick={() => setSocialMode("owned")} className={`px-3 py-1.5 rounded-xl font-bold ${socialMode === "owned" ? "bg-slate-900 text-white dark:bg-amber-500" : "bg-slate-100 dark:bg-slate-800"}`}>{bi(lang, "كلب آخر من حسابك", "Another Dog in Account")}</button>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 grid grid-cols-1 sm:grid-cols-6 gap-2.5 items-center">
            {socialMode === "custom" && (
              <>
                <input value={otherName} onChange={(e) => setOtherName(e.target.value)} placeholder={bi(lang, "اسم الكلب الآخر", "Dog name")} className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
                <input value={otherBreed} onChange={(e) => setOtherBreed(e.target.value)} placeholder={bi(lang, "السلالة", "Breed")} className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
                <input type="number" value={otherWeight} onChange={(e) => setOtherWeight(Number(e.target.value))} placeholder="kg" className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
              </>
            )}
            {socialMode === "adoptable" && (
              <select value={selectedAdoptDogId} onChange={(e) => setSelectedAdoptDogId(e.target.value)} className="sm:col-span-3 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold">
                {adoptDogs.map((d) => <option key={d.id} value={d.id}>{d.nameAr} — {d.breedAr} ({d.ageAr})</option>)}
              </select>
            )}
            {socialMode === "owned" && (
              <select value={selectedOwnedPetBId} onChange={(e) => setSelectedOwnedPetBId(e.target.value)} className="sm:col-span-3 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold">
                {allPets.filter((p) => p.id !== petId).map((p) => <option key={p.id} value={p.id}>{p.name} — {p.breedLabel}</option>)}
              </select>
            )}
            <label className="flex items-center gap-1.5 font-bold">
              <input type="checkbox" checked={hasKids} onChange={(e) => setHasKids(e.target.checked)} /> {bi(lang, "وجود أطفال", "Kids")}
            </label>
            <label className="flex items-center gap-1.5 font-bold">
              <input type="checkbox" checked={tightIndoorSpace} onChange={(e) => setTightIndoorSpace(e.target.checked)} /> {bi(lang, "شقة صغيرة", "Small Space")}
            </label>
            <button type="button" onClick={() => runSocialCheck(false)} className="px-4 py-2 rounded-xl bg-amber-500 text-white font-bold">{bi(lang, "تقييم التوافق", "Evaluate Fit")}</button>
          </div>

          {socialReport && (
            <div className="p-4 rounded-2xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/20 space-y-2.5">
              <div className="flex items-center justify-between">
                <strong className="text-sm font-black">{bi(lang, "درجة الجاهزية والتوافق:", "Compatibility Score:")} {socialReport.compatibilityScore}% ({socialReport.riskTier})</strong>
                <button onClick={() => runSocialCheck(true)} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold">
                  {bi(lang, "بدء بروتوكول التعارف في المختبر", "Launch 14-Day Intro Experiment")}
                </button>
              </div>
              <div className="space-y-1">
                {socialReport.evidenceDriversAr.map((d, i) => <p key={i}>• {d}</p>)}
              </div>
              <div className="pt-2 border-t border-emerald-200 dark:border-emerald-800 space-y-1">
                <strong>{bi(lang, "خطة التعارف المقاسة (14 يوماً):", "Measured 14-Day Introduction Protocol:")}</strong>
                {socialReport.gradualIntroPlanDays.map((p, i) => <p key={i} className="text-slate-600 dark:text-slate-300">{p}</p>)}
              </div>
            </div>
          )}
        </div>
      )}

      {labTab === "baseline" && baseline && (
        <div className="space-y-4 text-xs">
          <form onSubmit={saveBaseline} className="grid grid-cols-2 sm:grid-cols-5 gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 items-end">
            <div>
              <label className="text-slate-400 block mb-1">{bi(lang, "وزن الأساس (كجم)", "Baseline Weight (kg)")}</label>
              <input type="number" step="0.1" value={editWeight} onChange={(e) => setEditWeight(Number(e.target.value))} className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold" />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">{bi(lang, "النشاط المعتاد (د/يوم)", "Activity (min/day)")}</label>
              <input type="number" value={editActivity} onChange={(e) => setEditActivity(Number(e.target.value))} className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold" />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">{bi(lang, "عتبة الأمان (أمتار)", "Threshold (m)")}</label>
              <input type="number" value={editThreshold} onChange={(e) => setEditThreshold(Number(e.target.value))} className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold" />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">{bi(lang, "هضم الأساس", "Digestion Baseline")}</label>
              <select value={editDigestion} onChange={(e) => setEditDigestion(e.target.value as typeof editDigestion)} className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold">
                <option value="normal">{bi(lang, "normal (طبيعي)", "Normal")}</option>
                <option value="sensitive">{bi(lang, "sensitive (حساس)", "Sensitive")}</option>
                <option value="variable">{bi(lang, "variable (متغير)", "Variable")}</option>
              </select>
            </div>
            <button type="submit" className="py-2 px-4 rounded-xl bg-amber-500 text-white font-bold">{bi(lang, "حفظ خط الأساس", "Save Baseline")}</button>
          </form>

          <div className="p-4 rounded-2xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/50 dark:bg-indigo-950/20 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1 max-w-xl">
              <strong className="block flex items-center gap-1.5 text-indigo-800 dark:text-indigo-300">
                {baseline.researchConsent ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : <ShieldAlert className="w-4 h-4 text-amber-500" />}
                {bi(lang, "المساهمة المجهولة الهوية في التعلم بين الكلاب (Cross-Dog Learning)", "Anonymized Cross-Dog Research Contribution")}
              </strong>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                {bi(
                  lang,
                  "عند التفعيل، تساهم نتائج التجارب الموثقة دون أي أسماء أو بيانات مالك أو سجلات تجارية إعلانية في تحسين مقترحات التجارب للكلاب المتقاربة.",
                  "When enabled, anonymized experiment outcomes help refine trial suggestions for similar dogs without exposing names, owner identity, or ad targeting."
                )}
              </p>
            </div>
            <button onClick={toggleResearchConsent} className={`px-4 py-2 rounded-xl font-bold text-white ${baseline.researchConsent ? "bg-emerald-600" : "bg-slate-800"}`}>
              {baseline.researchConsent
                ? bi(lang, "الموافقة البحثية مفعّلة (انقر للإلغاء)", "Research Consent Active (Click to Revoke)")
                : bi(lang, "تفعيل المساهمة البحثية المجهولة", "Enable Anonymized Research Opt-In")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
