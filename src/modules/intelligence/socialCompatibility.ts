export interface DogSocialProfileInput {
  name: string;
  breedLabel: string;
  weightKg: number;
  ageMonths: number;
  socialThresholdMeters: number;
  warningSignalsCount: number;
  validatedCalmCount: number;
}

export interface SocialCompatibilityReport {
  compatibilityScore: number;
  riskTier: "high_harmony" | "gradual_protocol_required" | "supervised_caution";
  evidenceDriversAr: string[];
  gradualIntroPlanDays: string[];
  recommendedExperimentTitleAr: string;
}

/**
 * Evaluates actual observed social/physical readiness between two individual dogs
 * instead of relying solely on generic breed stereotypes.
 */
export function evaluateSocialCompatibility(
  dogA: DogSocialProfileInput,
  dogB: DogSocialProfileInput,
  household: { hasKids?: boolean; tightIndoorSpace?: boolean }
): SocialCompatibilityReport {
  let score = 78;
  const drivers: string[] = [];

  const ratio = Math.max(dogA.weightKg, dogB.weightKg) / Math.max(1, Math.min(dogA.weightKg, dogB.weightKg));
  if (ratio >= 3) {
    score -= 18;
    drivers.push(`فارق الحجم كبير (${dogA.weightKg} كجم مقابل ${dogB.weightKg} كجم) — يستلزم فواصل أمان أثناء اللعب.`);
  } else {
    drivers.push("فارق الوزن بين الكلبين متقارب وآمن للحركة المشتركة.");
  }

  const maxThreshold = Math.max(dogA.socialThresholdMeters, dogB.socialThresholdMeters);
  if (maxThreshold >= 8) {
    score -= 14;
    drivers.push(`عتبة الأمان الاجتماعية المسجلة تصل إلى ${maxThreshold} أمتار، ما يتطلب تعارفاً متدرج المسافة.`);
  }

  const totalWarnings = dogA.warningSignalsCount + dogB.warningSignalsCount;
  if (totalWarnings > 0) {
    score -= Math.min(25, totalWarnings * 9);
    drivers.push(`تم رصد ${totalWarnings} إشارة توتر/حراسة موارد سابقة في سجل الأدلة.`);
  }

  const totalCalmValidated = dogA.validatedCalmCount + dogB.validatedCalmCount;
  if (totalCalmValidated > 0) {
    score += Math.min(12, totalCalmValidated * 4);
    drivers.push(`توجد ${totalCalmValidated} نتائج هدوء موثقة (Validated) ترفع جاهزية التعايش.`);
  }

  if (household.tightIndoorSpace && ratio >= 2) {
    score -= 8;
    drivers.push("ضيق المساحة الداخلية قد يزيد احتكاك الموارد في الأيام الأولى.");
  }
  if (household.hasKids && totalWarnings > 0) {
    score -= 6;
    drivers.push("وجود أطفال مع تاريخ توتر يتطلب مناطق فصل مادية واضحة وبوابات أمان.");
  }

  const clamped = Math.max(15, Math.min(96, score));
  const riskTier: SocialCompatibilityReport["riskTier"] =
    clamped >= 72 ? "high_harmony" : clamped >= 50 ? "gradual_protocol_required" : "supervised_caution";

  const gradualIntroPlanDays = [
    `الأيام 1–3 (المشي الموازي المحايد): نزهة متزامنة على مسافة ${Math.max(4, maxThreshold)} أمتار خارج المنزل دون احتكاك مباشر، ومكافأة النظرات الهادئة.`,
    "الأيام 4–7 (حواجز وفصل الموارد): تقديم وجبات ومكافآت في غرف منفصلة وإزالة الألعاب المشتركة تماماً أثناء الجلسات القصيرة (5 دقائق).",
    "الأيام 8–14 (قياس النتيجة في المختبر): تسجيل درجة الهدوء والتوتر بعد 3 لقاءات متكررة داخل Care Experiment قبل التعايش الحر."
  ];

  return {
    compatibilityScore: clamped,
    riskTier,
    evidenceDriversAr: drivers,
    gradualIntroPlanDays,
    recommendedExperimentTitleAr: `بروتوكول تعارف: ${dogA.name} مع ${dogB.name}`
  };
}
