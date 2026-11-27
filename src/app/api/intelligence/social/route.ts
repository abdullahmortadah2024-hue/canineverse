import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { pets, dogBaselineProfiles, evidenceNodes, adoptableDogs } from "@/db/schema";
import { getSession } from "@/modules/auth/session";
import { verifyPetWriteAccess } from "@/modules/auth/petAccess";
import { evaluateSocialCompatibility } from "@/modules/intelligence/socialCompatibility";
import { startCareExperiment } from "@/modules/intelligence/experiments";

const SocialCompareSchema = z.object({
  petAId: z.string().min(1),
  petBId: z.string().optional(),
  adoptableDogId: z.string().optional(),
  customDogB: z
    .object({
      name: z.string().min(1),
      breedLabel: z.string().min(1),
      weightKg: z.number().min(1).max(110),
      ageMonths: z.number().int().min(2).max(240),
      socialThresholdMeters: z.number().int().min(0).max(50).default(5)
    })
    .optional(),
  hasKids: z.boolean().optional(),
  tightIndoorSpace: z.boolean().optional(),
  launchExperiment: z.boolean().optional()
});

function computeAgeMonths(dobIso: string) {
  const diffMs = Date.now() - Date.parse(dobIso);
  return Math.max(2, Math.round(diffMs / (1000 * 60 * 60 * 24 * 30)));
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const body = await req.json();
  const parsed = SocialCompareSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "بيانات مقارنة التوافق غير صالحة." }, { status: 400 });

  const accessA = await verifyPetWriteAccess(parsed.data.petAId, session);
  if (!accessA.authorized || !accessA.pet) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }
  const petA = accessA.pet;
  const [baseA] = await db.select().from(dogBaselineProfiles).where(eq(dogBaselineProfiles.petId, petA.id)).limit(1);
  const evA = await db.select().from(evidenceNodes).where(eq(evidenceNodes.petId, petA.id));

  const dogAProfile = {
    name: petA.name,
    breedLabel: petA.breedLabel,
    weightKg: petA.weightKg,
    ageMonths: computeAgeMonths(petA.dob),
    socialThresholdMeters: baseA?.socialThresholdMeters ?? 5,
    warningSignalsCount: evA.filter((e) => e.domain === "behavior" && (e.summaryAr.includes("توتر") || e.summaryAr.includes("حراسة"))).length,
    validatedCalmCount: evA.filter((e) => e.epistemicTier === "validated" && e.summaryAr.includes("هدوء")).length
  };

  let dogBProfile;
  if (parsed.data.petBId) {
    const [petB] = await db.select().from(pets).where(eq(pets.id, parsed.data.petBId)).limit(1);
    if (!petB || petB.ownerId !== session.userId) {
      return NextResponse.json({ error: "ملف الكلب الثاني غير موجود في حسابك." }, { status: 404 });
    }
    const [baseB] = await db.select().from(dogBaselineProfiles).where(eq(dogBaselineProfiles.petId, petB.id)).limit(1);
    const evB = await db.select().from(evidenceNodes).where(eq(evidenceNodes.petId, petB.id));
    dogBProfile = {
      name: petB.name,
      breedLabel: petB.breedLabel,
      weightKg: petB.weightKg,
      ageMonths: computeAgeMonths(petB.dob),
      socialThresholdMeters: baseB?.socialThresholdMeters ?? 5,
      warningSignalsCount: evB.filter((e) => e.domain === "behavior" && (e.summaryAr.includes("توتر") || e.summaryAr.includes("حراسة"))).length,
      validatedCalmCount: evB.filter((e) => e.epistemicTier === "validated" && e.summaryAr.includes("هدوء")).length
    };
  } else if (parsed.data.adoptableDogId) {
    const [ad] = await db.select().from(adoptableDogs).where(eq(adoptableDogs.id, parsed.data.adoptableDogId)).limit(1);
    if (!ad) return NextResponse.json({ error: "كلب التبني غير موجود." }, { status: 404 });
    const sizeWeightMap = { small: 8, medium: 18, large: 30 };
    dogBProfile = {
      name: ad.nameAr,
      breedLabel: ad.breedAr,
      weightKg: sizeWeightMap[ad.size] || 18,
      ageMonths: 18,
      socialThresholdMeters: ad.goodWithKids ? 4 : 7,
      warningSignalsCount: 0,
      validatedCalmCount: ad.goodWithKids ? 1 : 0
    };
  } else if (parsed.data.customDogB) {
    dogBProfile = {
      ...parsed.data.customDogB,
      warningSignalsCount: 0,
      validatedCalmCount: 0
    };
  } else {
    return NextResponse.json({ error: "أدخل بيانات الكلب الثاني أو اختر كلباً مسجلاً." }, { status: 400 });
  }

  const report = evaluateSocialCompatibility(dogAProfile, dogBProfile, {
    hasKids: parsed.data.hasKids,
    tightIndoorSpace: parsed.data.tightIndoorSpace
  });

  let createdExperiment = null;
  if (parsed.data.launchExperiment) {
    createdExperiment = await startCareExperiment({
      petId: petA.id,
      ownerUserId: session.userId,
      actorRole: session.role,
      category: "social_intro",
      titleAr: report.recommendedExperimentTitleAr,
      hypothesisAr: `درجة التوافق المبدئية ${report.compatibilityScore}% وفق بيانات السجل الفردي، ونختبر التحسن بالتدرج المكاني.`,
      interventionAr: report.gradualIntroPlanDays[0],
      baselineMetricLabelAr: "هدوء التعارف عند مسافة الأمان (1-10)",
      baselineScore1To10: Math.max(2, Math.min(9, Math.round(report.compatibilityScore / 12))),
      durationDays: 14
    });
  }

  return NextResponse.json({ report, createdExperiment });
}
