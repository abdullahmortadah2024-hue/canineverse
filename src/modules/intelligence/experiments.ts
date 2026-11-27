import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  pets,
  dogBaselineProfiles,
  careExperiments,
  experimentObservations,
  outcomeAssessments,
  auditLogs
} from "@/db/schema";
import { evaluateValidationEligibility, linkEvidenceRelation, recordEvidenceNode } from "./evidenceGraph";

export type ExperimentCategory =
  | "food_change"
  | "training_protocol"
  | "behavior_desensitization"
  | "environment_shift"
  | "social_intro";

export type ObservationPhase = "baseline_pre" | "mid_check" | "post_outcome";

export interface PureOutcomeComputation {
  deltaScore: number;
  outcomeStatus: "improved" | "unchanged" | "worsened" | "inconclusive";
  causalConfidence: "low_confounded" | "moderate_correlational" | "high_repeated_validated";
  promotedTier: "observed" | "validated";
  summaryAr: string;
}

/**
 * Pure causal guard evaluation: separates temporal correlation from repeated confound-free validation.
 */
export function computeOutcomeAssessment(params: {
  observations: Array<{ phase: ObservationPhase; scoreScale1To10: number }>;
  confounders: string[];
  expertSigned: boolean;
}): PureOutcomeComputation {
  const preObs = params.observations.filter((o) => o.phase === "baseline_pre");
  const postObs = params.observations.filter((o) => o.phase === "post_outcome");
  const midObs = params.observations.filter((o) => o.phase === "mid_check");

  const effectivePost = postObs.length > 0 ? postObs : midObs;
  if (effectivePost.length === 0) {
    return {
      deltaScore: 0,
      outcomeStatus: "inconclusive",
      causalConfidence: "moderate_correlational",
      promotedTier: "observed",
      summaryAr: "لم تُسجَّل قياسات بعدية كافية بعد التدخل؛ تبقى النتيجة غير محسومة وتحتاج لمتابعة."
    };
  }

  const avgPre = preObs.length
    ? preObs.reduce((acc, o) => acc + o.scoreScale1To10, 0) / preObs.length
    : 5;
  const avgPost = effectivePost.reduce((acc, o) => acc + o.scoreScale1To10, 0) / effectivePost.length;
  const deltaScore = Math.round((avgPost - avgPre) * 10) / 10;

  let outcomeStatus: PureOutcomeComputation["outcomeStatus"] = "unchanged";
  if (deltaScore >= 1.0) outcomeStatus = "improved";
  else if (deltaScore <= -1.0) outcomeStatus = "worsened";

  const confoundersCount = params.confounders.filter((c) => c.trim().length > 0).length;
  const eligibility = evaluateValidationEligibility({
    repeatedMeasurements: postObs.length,
    confoundersCount,
    expertSigned: params.expertSigned
  });

  if (confoundersCount > 0) {
    return {
      deltaScore,
      outcomeStatus,
      causalConfidence: "low_confounded",
      promotedTier: "observed",
      summaryAr: `تغيّر المؤشر بمقدار (${deltaScore >= 0 ? "+" : ""}${deltaScore}) مع رصد ${confoundersCount} عامل/عوامل متداخلة (${params.confounders.join("، ")})؛ يُوثّق كارتباط محتمل لا كعلاقة سببية مؤكدة.`
    };
  }

  if (eligibility.eligible) {
    return {
      deltaScore,
      outcomeStatus,
      causalConfidence: "high_repeated_validated",
      promotedTier: "validated",
      summaryAr: `تغيّر موثّق بمقدار (${deltaScore >= 0 ? "+" : ""}${deltaScore}) استناداً إلى ${postObs.length} قياس/قياسات بعدية متسقة ودون عوامل متداخلة مسجلة.`
    };
  }

  return {
    deltaScore,
    outcomeStatus,
    causalConfidence: "moderate_correlational",
    promotedTier: "observed",
    summaryAr: `مؤشر أولي بتغير (${deltaScore >= 0 ? "+" : ""}${deltaScore}) من قياس واحد؛ يُرجى إضافة قياس بعدي ثانٍ أو مراجعة مختص قبل اعتماده كـ Validated.`
  };
}

export async function ensureAndUpdateBaselineProfile(
  petId: string,
  userId: string,
  actorRole: string,
  patch?: {
    baselineWeightKg?: number;
    baselineActivityMin?: number;
    digestionBaseline?: "normal" | "sensitive" | "variable";
    socialThresholdMeters?: number;
    temperamentNotes?: string;
    researchConsent?: boolean;
  }
) {
  const [pet] = await db.select().from(pets).where(eq(pets.id, petId)).limit(1);
  if (!pet) throw new Error("ملف الكلب غير موجود");

  const [existing] = await db
    .select()
    .from(dogBaselineProfiles)
    .where(eq(dogBaselineProfiles.petId, petId))
    .limit(1);

  const now = new Date().toISOString();

  if (!existing) {
    const initial = {
      petId,
      baselineWeightKg: patch?.baselineWeightKg ?? pet.weightKg,
      baselineActivityMin: patch?.baselineActivityMin ?? Math.max(30, pet.walkMinutesToday || 40),
      digestionBaseline: patch?.digestionBaseline ?? ("normal" as const),
      socialThresholdMeters: patch?.socialThresholdMeters ?? 5,
      temperamentNotes: patch?.temperamentNotes ?? pet.personalityTag,
      researchConsent: patch?.researchConsent ?? false,
      researchConsentAt: patch?.researchConsent ? now : null,
      updatedAt: now
    };
    await db.insert(dogBaselineProfiles).values(initial);
    return initial;
  }

  if (!patch) return existing;

  const updatedValues = {
    baselineWeightKg: patch.baselineWeightKg ?? existing.baselineWeightKg,
    baselineActivityMin: patch.baselineActivityMin ?? existing.baselineActivityMin,
    digestionBaseline: patch.digestionBaseline ?? existing.digestionBaseline,
    socialThresholdMeters: patch.socialThresholdMeters ?? existing.socialThresholdMeters,
    temperamentNotes: patch.temperamentNotes ?? existing.temperamentNotes,
    researchConsent: patch.researchConsent !== undefined ? patch.researchConsent : existing.researchConsent,
    researchConsentAt:
      patch.researchConsent === true && !existing.researchConsent
        ? now
        : patch.researchConsent === false
          ? null
          : existing.researchConsentAt,
    updatedAt: now
  };

  await db.update(dogBaselineProfiles).set(updatedValues).where(eq(dogBaselineProfiles.petId, petId));

  await db.insert(auditLogs).values({
    id: `aud-${crypto.randomUUID()}`,
    actorUserId: userId,
    actorRole,
    action: "BASELINE_PROFILE_UPDATED",
    targetType: "dog_baseline",
    targetId: petId,
    detailsJson: JSON.stringify({ researchConsent: updatedValues.researchConsent }),
    createdAt: now
  });

  return { petId, ...updatedValues };
}

export async function startCareExperiment(input: {
  petId: string;
  ownerUserId: string;
  actorRole: string;
  category: ExperimentCategory;
  titleAr: string;
  hypothesisAr: string;
  interventionAr: string;
  baselineMetricLabelAr: string;
  baselineScore1To10: number;
  confounders?: string[];
  durationDays?: number;
  linkedEvidenceNodeId?: string | null;
  cohortPriorRef?: string | null;
}) {
  const id = `exp-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const domainMap = {
    food_change: "nutrition",
    training_protocol: "training",
    behavior_desensitization: "behavior",
    environment_shift: "environment",
    social_intro: "social"
  } as const;

  let hypothesisNodeId = input.linkedEvidenceNodeId || null;
  if (!hypothesisNodeId) {
    const ev = await recordEvidenceNode({
      petId: input.petId,
      domain: domainMap[input.category],
      sourceType: "owner",
      summaryAr: `نقطة انطلاق تجربة (${input.titleAr}): ${input.hypothesisAr}`,
      context: { confounders: input.confounders || [], baselineScore: input.baselineScore1To10 },
      createdByUserId: input.ownerUserId,
      actorRole: input.actorRole
    });
    hypothesisNodeId = ev.id;
  }

  await db.insert(careExperiments).values({
    id,
    petId: input.petId,
    ownerUserId: input.ownerUserId,
    category: input.category,
    titleAr: input.titleAr.trim(),
    hypothesisAr: input.hypothesisAr.trim(),
    interventionAr: input.interventionAr.trim(),
    linkedEvidenceNodeId: hypothesisNodeId,
    cohortPriorRef: input.cohortPriorRef || null,
    confoundersJson: JSON.stringify(input.confounders || []),
    durationDays: input.durationDays ?? 14,
    status: "active",
    startedAt: now,
    updatedAt: now
  });

  await db.insert(experimentObservations).values({
    id: `obs-${crypto.randomUUID()}`,
    experimentId: id,
    petId: input.petId,
    phase: "baseline_pre",
    metricLabelAr: input.baselineMetricLabelAr.trim(),
    scoreScale1To10: input.baselineScore1To10,
    notesAr: "قياس خط الأساس قبل بدء التدخل",
    sourceType: "owner",
    observedAt: now
  });

  await db.insert(auditLogs).values({
    id: `aud-${crypto.randomUUID()}`,
    actorUserId: input.ownerUserId,
    actorRole: input.actorRole,
    action: "CARE_EXPERIMENT_STARTED",
    targetType: "care_experiment",
    targetId: id,
    detailsJson: JSON.stringify({ petId: input.petId, category: input.category }),
    createdAt: now
  });

  const [created] = await db.select().from(careExperiments).where(eq(careExperiments.id, id)).limit(1);
  return created;
}

export async function addExperimentMeasurementAndAssess(input: {
  experimentId: string;
  actorUserId: string;
  actorRole: string;
  phase: ObservationPhase;
  metricLabelAr: string;
  scoreScale1To10: number;
  notesAr: string;
  extraConfounders?: string[];
  finalizeAssessment?: boolean;
}) {
  const [exp] = await db
    .select()
    .from(careExperiments)
    .where(eq(careExperiments.id, input.experimentId))
    .limit(1);
  if (!exp) throw new Error("التجربة غير موجودة.");

  const now = new Date().toISOString();
  const sourceType =
    input.actorRole === "verified_vet"
      ? ("verified_vet" as const)
      : input.actorRole === "provider"
        ? ("verified_provider" as const)
        : ("owner" as const);

  const existingConfounders: string[] = JSON.parse(exp.confoundersJson || "[]");
  const mergedConfounders = Array.from(
    new Set([...existingConfounders, ...(input.extraConfounders || []).map((s) => s.trim()).filter(Boolean)])
  );

  await db.insert(experimentObservations).values({
    id: `obs-${crypto.randomUUID()}`,
    experimentId: exp.id,
    petId: exp.petId,
    phase: input.phase,
    metricLabelAr: input.metricLabelAr.trim(),
    scoreScale1To10: input.scoreScale1To10,
    notesAr: input.notesAr.trim(),
    sourceType,
    observedAt: now
  });

  if (mergedConfounders.length !== existingConfounders.length) {
    await db
      .update(careExperiments)
      .set({ confoundersJson: JSON.stringify(mergedConfounders), updatedAt: now })
      .where(eq(careExperiments.id, exp.id));
  }

  let assessment = null;
  if (input.finalizeAssessment || input.phase === "post_outcome") {
    const allObs = await db
      .select()
      .from(experimentObservations)
      .where(eq(experimentObservations.experimentId, exp.id))
      .orderBy(desc(experimentObservations.observedAt));

    const computed = computeOutcomeAssessment({
      observations: allObs.map((o) => ({
        phase: o.phase as ObservationPhase,
        scoreScale1To10: o.scoreScale1To10
      })),
      confounders: mergedConfounders,
      expertSigned: input.actorRole === "verified_vet"
    });

    const assessmentId = `out-${crypto.randomUUID()}`;
    await db.insert(outcomeAssessments).values({
      id: assessmentId,
      experimentId: exp.id,
      petId: exp.petId,
      outcomeStatus: computed.outcomeStatus,
      causalConfidence: computed.causalConfidence,
      promotedTier: computed.promotedTier,
      deltaScore: computed.deltaScore,
      confoundersDetectedCount: mergedConfounders.length,
      summaryAr: computed.summaryAr,
      assessedByRole: input.actorRole,
      assessedAt: now
    });

    if (input.finalizeAssessment) {
      await db
        .update(careExperiments)
        .set({
          status: computed.outcomeStatus === "inconclusive" ? "inconclusive" : "completed",
          updatedAt: now
        })
        .where(eq(careExperiments.id, exp.id));
    }

    const domain = exp.category === "food_change" ? "nutrition" : exp.category === "training_protocol" ? "training" : exp.category === "social_intro" ? "social" : "behavior";
    const resultNode = await recordEvidenceNode({
      petId: exp.petId,
      domain,
      sourceType: sourceType === "verified_vet" ? "verified_vet" : "measured_metric",
      sourceRefId: assessmentId,
      summaryAr: `نتيجة تجربة "${exp.titleAr}": ${computed.summaryAr}`,
      context: { deltaScore: computed.deltaScore, confounders: mergedConfounders, outcomeStatus: computed.outcomeStatus },
      confidencePct: computed.promotedTier === "validated" ? 94 : mergedConfounders.length > 0 ? 52 : 76,
      createdByUserId: input.actorUserId,
      actorRole: input.actorRole,
      overrideTierToValidated: computed.promotedTier === "validated"
    });

    if (exp.linkedEvidenceNodeId) {
      await linkEvidenceRelation({
        petId: exp.petId,
        fromNodeId: exp.linkedEvidenceNodeId,
        toNodeId: resultNode.id,
        relationType:
          mergedConfounders.length > 0
            ? "confounds"
            : computed.outcomeStatus === "improved"
              ? "supports"
              : computed.outcomeStatus === "worsened"
                ? "contradicts"
                : "precedes",
        noteAr: mergedConfounders.length ? `عوامل متداخلة: ${mergedConfounders.join("، ")}` : undefined
      });
    }

    const [row] = await db.select().from(outcomeAssessments).where(eq(outcomeAssessments.id, assessmentId)).limit(1);
    assessment = row;
  }

  return { ok: true, assessment, confounders: mergedConfounders };
}
