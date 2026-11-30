import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  pets,
  dogBaselineProfiles,
  evidenceNodes,
  evidenceRelations,
  careExperiments,
  experimentObservations,
  outcomeAssessments,
  trainingProgress,
  medicalRecords,
  weightLogs
} from "@/db/schema";

export const MIN_COHORT_SAMPLE_SIZE = 5;

export interface CohortPriorSuggestion {
  cohortPriorRef: string;
  category: "food_change" | "training_protocol" | "behavior_desensitization" | "environment_shift" | "social_intro";
  sampleSize: number;
  improvedRatePct: number;
  suggestedInterventionAr: string;
  cautionAr: string;
}

/**
 * Pure cohort prior aggregator: computes anonymized non-confounded exploratory patterns strictly from consenting pets,
 * enforcing a minimum k-anonymity / sample threshold (default n >= 5) before surfacing percentages.
 */
export function aggregateAnonymizedCohortPriors(params: {
  targetPetId: string;
  targetBreedId: string | null;
  targetWeightKg: number;
  consentingBaselines: Array<{ petId: string; researchConsent: boolean; baselineWeightKg: number }>;
  allPets: Array<{ id: string; breedId: string | null; weightKg: number }>;
  completedExperiments: Array<{
    id: string;
    petId: string;
    category: "food_change" | "training_protocol" | "behavior_desensitization" | "environment_shift" | "social_intro";
    interventionAr: string;
  }>;
  assessments: Array<{ experimentId: string; outcomeStatus: string; causalConfidence: string }>;
  minSampleSize?: number;
}): CohortPriorSuggestion[] {
  const minSamples = params.minSampleSize ?? MIN_COHORT_SAMPLE_SIZE;
  const consentingMap = new Set(
    params.consentingBaselines.filter((b) => b.researchConsent && b.petId !== params.targetPetId).map((b) => b.petId)
  );

  const similarPetIds = new Set(
    params.allPets
      .filter((p) => {
        if (!consentingMap.has(p.id)) return false;
        const sameBreed = Boolean(params.targetBreedId && p.breedId === params.targetBreedId);
        const similarWeight = Math.abs(p.weightKg - params.targetWeightKg) <= Math.max(6, params.targetWeightKg * 0.4);
        return sameBreed || similarWeight;
      })
      .map((p) => p.id)
  );

  const assessByExp = new Map<string, { outcomeStatus: string; causalConfidence: string }>();
  for (const a of params.assessments) {
    if (!assessByExp.has(a.experimentId)) {
      assessByExp.set(a.experimentId, a);
    }
  }

  const buckets = new Map<
    string,
    { category: CohortPriorSuggestion["category"]; total: number; improvedValid: number; sampleText: string }
  >();

  for (const exp of params.completedExperiments) {
    if (!similarPetIds.has(exp.petId)) continue;
    const assess = assessByExp.get(exp.id);
    if (!assess || assess.causalConfidence === "low_confounded") continue;

    const bucket = buckets.get(exp.category) || {
      category: exp.category,
      total: 0,
      improvedValid: 0,
      sampleText: exp.interventionAr
    };
    bucket.total += 1;
    if (assess.outcomeStatus === "improved") bucket.improvedValid += 1;
    buckets.set(exp.category, bucket);
  }

  const out: CohortPriorSuggestion[] = [];
  for (const [cat, stats] of buckets.entries()) {
    if (stats.total < minSamples) continue;
    const rate = Math.round((stats.improvedValid / stats.total) * 100);
    if (rate < 50) continue;
    out.push({
      cohortPriorRef: `cohort-${cat}-v1`,
      category: stats.category,
      sampleSize: stats.total,
      improvedRatePct: rate,
      suggestedInterventionAr: stats.sampleText,
      cautionAr:
        "نمط إحصائي استكشافي مجهول الهوية (n>=5) من كلاب متقاربة وافق ملاكها بحثياً؛ ليس دليلاً سريرياً ويُقترح كتجربة فردية بإشراف بيطري عند اللزوم."
    });
  }
  return out.sort((a, b) => b.improvedRatePct - a.improvedRatePct).slice(0, 3);
}

export interface PredictiveAlert {
  id: string;
  severity: "attention" | "info";
  titleAr: string;
  detailAr: string;
  suggestedActionAr: string;
}

/**
 * Predictive Care Intelligence: detects longitudinal baseline deviations and repeated regressions
 * purely as early monitoring alerts (never diagnostic).
 */
export function detectBaselineDeviations(params: {
  petWeightKg: number;
  walkMinutesToday: number;
  baseline: {
    baselineWeightKg: number;
    baselineActivityMin: number;
    digestionBaseline: string;
  } | null;
  assessments: Array<{ outcomeStatus: string; deltaScore: number }>;
  activeExperiments: Array<{ titleAr: string; durationDays: number; startedAt: string }>;
}): PredictiveAlert[] {
  const alerts: PredictiveAlert[] = [];
  const base = params.baseline;

  if (base) {
    const weightDiffRatio = Math.abs(params.petWeightKg - base.baselineWeightKg) / Math.max(1, base.baselineWeightKg);
    if (weightDiffRatio >= 0.08) {
      const pct = Math.round(weightDiffRatio * 100);
      const dir = params.petWeightKg > base.baselineWeightKg ? "ارتفاع" : "انخفاض";
      alerts.push({
        id: "pred-weight-drift",
        severity: "attention",
        titleAr: `انحراف عن خط الأساس للوزن (${dir} ${pct}%)`,
        detailAr: `الوزن الحالي ${params.petWeightKg} كجم مقابل خط الأساس ${base.baselineWeightKg} كجم.`,
        suggestedActionAr: "راجع حصص التغذية اليومية أو افتح تجربة غذائية لقياس السبب واستشر الطبيب إذا استمر التغير."
      });
    }

    if (params.walkMinutesToday > 0 && params.walkMinutesToday < base.baselineActivityMin * 0.6) {
      alerts.push({
        id: "pred-activity-drop",
        severity: "info",
        titleAr: "انخفاض النشاط اليومي مقارنة بالمعتاد",
        detailAr: `المشي المسجل (${params.walkMinutesToday} دقيقة) أقل من عتبة الأساس المعتادة (${base.baselineActivityMin} دقيقة).`,
        suggestedActionAr: "راقب مستوى الحماس والحركة؛ قد يرتبط بالطقس الحار أو إجهاد عابر."
      });
    }
  }

  const worsenedCount = params.assessments.filter((a) => a.outcomeStatus === "worsened").length;
  if (worsenedCount > 0) {
    alerts.push({
      id: "pred-worsened-outcome",
      severity: "attention",
      titleAr: "رصد تراجع في نتائج تجربة رعاية سابقة",
      detailAr: `سُجّل ${worsenedCount} تقييم متراجع في المختبر؛ يُنصح بمراجعة العوامل المتداخلة وعدم تكرار نفس التدخل.`,
      suggestedActionAr: "شارك التقرير الزمني مع الطبيب البيطري أو عدّل البروتوكول."
    });
  }

  const nowMs = Date.now();
  for (const exp of params.activeExperiments) {
    const elapsedDays = Math.floor((nowMs - Date.parse(exp.startedAt)) / (1000 * 60 * 60 * 24));
    if (elapsedDays >= exp.durationDays) {
      alerts.push({
        id: `pred-exp-due-${exp.titleAr.slice(0, 8)}`,
        severity: "info",
        titleAr: `تجربة جاهزة للتقييم النهائي: ${exp.titleAr}`,
        detailAr: `مرّ ${elapsedDays} يوماً منذ بدء التجربة (المدة المستهدفة ${exp.durationDays} يوماً).`,
        suggestedActionAr: "سجّل القياس البعدي في مختبر السبب والنتيجة لحسم الأثر."
      });
    }
  }

  return alerts;
}

/**
 * Builds the unified closed-loop Individual Learning Snapshot used both by Digital Twin UI and AI Companion context.
 */
export async function buildIndividualIntelligenceSnapshot(petId: string) {
  const [pet] = await db.select().from(pets).where(eq(pets.id, petId)).limit(1);
  if (!pet) return null;

  const [baseline] = await db
    .select()
    .from(dogBaselineProfiles)
    .where(eq(dogBaselineProfiles.petId, petId))
    .limit(1);

  const [nodes, relations, experiments, observations, assessments, trainings, records, weights] = await Promise.all([
    db.select().from(evidenceNodes).where(eq(evidenceNodes.petId, petId)).orderBy(desc(evidenceNodes.createdAt)).limit(50),
    db.select().from(evidenceRelations).where(eq(evidenceRelations.petId, petId)).limit(60),
    db.select().from(careExperiments).where(eq(careExperiments.petId, petId)).orderBy(desc(careExperiments.startedAt)).limit(25),
    db.select().from(experimentObservations).where(eq(experimentObservations.petId, petId)).orderBy(desc(experimentObservations.observedAt)).limit(60),
    db.select().from(outcomeAssessments).where(eq(outcomeAssessments.petId, petId)).orderBy(desc(outcomeAssessments.assessedAt)).limit(25),
    db.select().from(trainingProgress).where(eq(trainingProgress.petId, petId)),
    db.select().from(medicalRecords).where(eq(medicalRecords.petId, petId)).orderBy(desc(medicalRecords.recordedAt)).limit(20),
    db.select().from(weightLogs).where(eq(weightLogs.petId, petId)).orderBy(desc(weightLogs.recordedAt)).limit(15)
  ]);

  const countsByTier = {
    observed: nodes.filter((n) => n.epistemicTier === "observed").length,
    inferred: nodes.filter((n) => n.epistemicTier === "inferred").length,
    validated: nodes.filter((n) => n.epistemicTier === "validated").length
  };

  const completedTrainings = trainings.filter((t) => t.completed).length;

  // Cross-Dog anonymized cohort priors (only strictly consenting baselines)
  const [allBaselines, allPets, allExps, allAssessments] = await Promise.all([
    db.select({ petId: dogBaselineProfiles.petId, researchConsent: dogBaselineProfiles.researchConsent, baselineWeightKg: dogBaselineProfiles.baselineWeightKg }).from(dogBaselineProfiles),
    db.select({ id: pets.id, breedId: pets.breedId, weightKg: pets.weightKg }).from(pets),
    db.select({ id: careExperiments.id, petId: careExperiments.petId, category: careExperiments.category, interventionAr: careExperiments.interventionAr }).from(careExperiments),
    db.select({ experimentId: outcomeAssessments.experimentId, outcomeStatus: outcomeAssessments.outcomeStatus, causalConfidence: outcomeAssessments.causalConfidence }).from(outcomeAssessments)
  ]);

  const cohortPriors = aggregateAnonymizedCohortPriors({
    targetPetId: pet.id,
    targetBreedId: pet.breedId,
    targetWeightKg: pet.weightKg,
    consentingBaselines: allBaselines,
    allPets,
    completedExperiments: allExps as never,
    assessments: allAssessments
  });

  const validatedOutcomesText = assessments
    .slice(0, 3)
    .map((a) => `${a.outcomeStatus} (${a.causalConfidence}): ${a.summaryAr}`)
    .join(" | ");

  const promptContextSummaryAr = `ملف الذكاء الفردي للكلب ${pet.name}: أدلة مرصودة (${countsByTier.observed})، استنتاجات AI (${countsByTier.inferred})، نتائج موثقة (${countsByTier.validated})، خطوات تدريب مكتملة (${completedTrainings})، سجل طبي (${records.length}). أحدث النتائج: ${validatedOutcomesText || "لا توجد تجارب مكتملة بعد"}.`;

  const predictiveAlerts = detectBaselineDeviations({
    petWeightKg: pet.weightKg,
    walkMinutesToday: pet.walkMinutesToday,
    baseline: baseline || null,
    assessments,
    activeExperiments: experiments.filter((e) => e.status === "active")
  });

  return {
    pet,
    baseline: baseline || null,
    countsByTier,
    completedTrainingsCount: completedTrainings,
    nodes,
    relations,
    experiments,
    observations,
    assessments,
    records,
    weights,
    cohortPriors,
    predictiveAlerts,
    promptContextSummaryAr
  };
}
