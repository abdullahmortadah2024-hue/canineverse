import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  dogBaselineProfiles,
  careExperiments,
  outcomeAssessments,
  medicalRecords
} from "@/db/schema";
import { getSession } from "@/modules/auth/session";
import { verifyPetWriteAccess } from "@/modules/auth/petAccess";
import { recordEvidenceNode } from "@/modules/intelligence/evidenceGraph";
import { evaluateDogFoodTolerance } from "@/modules/intelligence/researchAndFood";
import { MIN_COHORT_SAMPLE_SIZE } from "@/modules/intelligence/individualLearning";

/**
 * GET /api/intelligence/research
 * Returns strictly anonymized, aggregate Canineverse Research Network telemetry
 * ONLY from owners who explicitly opted in (researchConsent === true),
 * enforcing k-anonymity suppression under MIN_COHORT_SAMPLE_SIZE.
 */
export async function GET() {
  const [baselines, experiments, assessments] = await Promise.all([
    db.select().from(dogBaselineProfiles),
    db.select().from(careExperiments),
    db.select().from(outcomeAssessments)
  ]);

  const consentingPetIds = new Set(baselines.filter((b) => b.researchConsent).map((b) => b.petId));
  const consentingExperiments = experiments.filter((e) => consentingPetIds.has(e.petId));
  const consentingExpIds = new Set(consentingExperiments.map((e) => e.id));
  const consentingAssessments = assessments.filter((a) => consentingExpIds.has(a.experimentId));

  const validatedAssessments = consentingAssessments.filter((a) => a.promotedTier === "validated");
  const confoundedAssessments = consentingAssessments.filter((a) => a.causalConfidence === "low_confounded");

  const categoryCounts = new Map<string, { total: number; improved: number; avgDeltaSum: number }>();
  for (const exp of consentingExperiments) {
    const assess = consentingAssessments.find((a) => a.experimentId === exp.id);
    if (!assess) continue;
    const item = categoryCounts.get(exp.category) || { total: 0, improved: 0, avgDeltaSum: 0 };
    item.total += 1;
    if (assess.outcomeStatus === "improved" && assess.causalConfidence !== "low_confounded") {
      item.improved += 1;
    }
    item.avgDeltaSum += assess.deltaScore;
    categoryCounts.set(exp.category, item);
  }

  const insights = Array.from(categoryCounts.entries()).map(([category, st]) => {
    const suppressedForPrivacy = st.total < MIN_COHORT_SAMPLE_SIZE;
    return {
      category,
      sampleSize: suppressedForPrivacy ? null : st.total,
      suppressedForPrivacy,
      minSampleRequired: MIN_COHORT_SAMPLE_SIZE,
      cleanSuccessRatePct: suppressedForPrivacy || st.total === 0 ? null : Math.round((st.improved / st.total) * 100),
      avgDeltaScore: suppressedForPrivacy || st.total === 0 ? null : Math.round((st.avgDeltaSum / st.total) * 10) / 10
    };
  });

  const aggregateBelowThreshold = consentingPetIds.size < MIN_COHORT_SAMPLE_SIZE;

  return NextResponse.json({
    privacyGuarantee: "anonymized_opt_in_only",
    minCohortSampleSize: MIN_COHORT_SAMPLE_SIZE,
    aggregateBelowThreshold,
    exploratoryNoticeAr:
      "بيانات استكشافية تطوعية وليست دليلاً سريرياً. تُحجب نسب الفئات الصغيرة (أقل من 5 تجارب) لحماية الخصوصية ومنع التعميم الإحصائي.",
    exploratoryNoticeEn:
      "Exploratory opt-in metrics only — NOT clinical evidence. Small cohorts (< 5 samples) are suppressed to protect anonymity and prevent statistical overgeneralization.",
    totalConsentingDogs: aggregateBelowThreshold ? null : consentingPetIds.size,
    totalConsentingExperiments: aggregateBelowThreshold ? null : consentingExperiments.length,
    validatedOutcomesCount: aggregateBelowThreshold ? null : validatedAssessments.length,
    confoundedExcludedCount: aggregateBelowThreshold ? null : confoundedAssessments.length,
    categoryInsights: insights
  });
}

const FoodCheckSchema = z.object({
  petId: z.string().min(1),
  foodNameAr: z.string().min(2).max(100),
  ingredientsText: z.string().min(2).max(500),
  kcalPer100g: z.number().min(100).max(600).default(365),
  toleranceOutcome: z.enum(["evaluate_only", "well_tolerated", "mild_upset", "rejected_or_allergic"]).default("evaluate_only"),
  logToHistory: z.boolean().default(false)
});

/**
 * POST /api/intelligence/research
 * Evaluates a dog food against toxicity + pet medical allergies and optionally logs Food Response History.
 */
export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const body = await req.json();
  const parsed = FoodCheckSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "بيانات فحص الطعام غير صالحة." }, { status: 400 });

  const access = await verifyPetWriteAccess(parsed.data.petId, session);
  if (!access.authorized || !access.pet) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const medRows = await db.select().from(medicalRecords).where(eq(medicalRecords.petId, access.pet.id));
  const allergies = medRows
    .filter((r) => r.recordType === "allergy")
    .map((r) => r.title);

  const evaluation = evaluateDogFoodTolerance({
    foodNameAr: parsed.data.foodNameAr,
    ingredientsText: parsed.data.ingredientsText,
    kcalPer100g: parsed.data.kcalPer100g,
    petWeightKg: access.pet.weightKg,
    knownAllergiesAr: allergies
  });

  let loggedNodeId: string | null = null;
  if (parsed.data.logToHistory) {
    const tolLabel =
      parsed.data.toleranceOutcome === "well_tolerated"
        ? "استجابة هضمية ممتازة"
        : parsed.data.toleranceOutcome === "mild_upset"
          ? "ملاحظة اضطراب/غازات خفيفة"
          : parsed.data.toleranceOutcome === "rejected_or_allergic"
            ? "رفض أو تفاعل تحسسي مرصود"
            : "فحص مبدئي للوجبة";

    const node = await recordEvidenceNode({
      petId: access.pet.id,
      domain: "nutrition",
      sourceType: "owner",
      summaryAr: `استجابة غذائية (${parsed.data.foodNameAr}): ${tolLabel} — الحصة التقديرية ${evaluation.recommendedDailyGrams} جم/يوم.`,
      context: {
        safetyGrade: evaluation.safetyGrade,
        kcalPer100g: parsed.data.kcalPer100g,
        toleranceOutcome: parsed.data.toleranceOutcome
      },
      createdByUserId: session.userId,
      actorRole: session.role
    });
    loggedNodeId = node.id;
  }

  return NextResponse.json({ evaluation, loggedNodeId });
}
