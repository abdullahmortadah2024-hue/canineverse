import { calculateNutrition } from "../clinical/calculators";
import { FOOD_SAFETY_LIST } from "../clinical/foods";

export interface FoodEvaluationInput {
  foodNameAr: string;
  ingredientsText: string;
  kcalPer100g: number;
  petWeightKg: number;
  activityFactor?: number;
  knownAllergiesAr?: string[];
}

export interface FoodEvaluationResult {
  safetyGrade: "suitable" | "caution_allergy_match" | "toxic_danger";
  dailyCaloriesMer: number;
  recommendedDailyGrams: number;
  flaggedHazardsAr: string[];
  allergyConflictsAr: string[];
  summaryAr: string;
}

const GENERIC_SKIP_TOKENS = new Set([
  "مُحلي",
  "محلي",
  "صناعي",
  "مطبوخة",
  "بشرية",
  "أدوية",
  "cooked",
  "human",
  "painkillers"
]);

function extractHazardTokens(nameAr: string, nameEn: string): string[] {
  const rawTokens = `${nameAr} ${nameEn}`
    .toLowerCase()
    .split(/[\s\/()&,،]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const normalized: string[] = [];
  for (const tok of rawTokens) {
    const cleanAr = tok.replace(/^(وال|ال)/, "");
    const cleanEn = cleanAr.length > 4 && cleanAr.endsWith("s") ? cleanAr.slice(0, -1) : cleanAr;
    if (cleanEn.length >= 3 && !GENERIC_SKIP_TOKENS.has(cleanEn) && !GENERIC_SKIP_TOKENS.has(cleanAr)) {
      normalized.push(cleanAr);
      if (cleanEn !== cleanAr) normalized.push(cleanEn);
    }
  }
  return Array.from(new Set(normalized));
}

/**
 * Evaluates food ingredients against clinical canine toxicity tables and the individual dog's
 * recorded allergies, while computing daily MER grams via the shared WSAVA nutrition engine.
 */
export function evaluateDogFoodTolerance(input: FoodEvaluationInput): FoodEvaluationResult {
  const ingLower = `${input.foodNameAr} ${input.ingredientsText}`.toLowerCase();
  const flaggedHazardsAr: string[] = [];
  const allergyConflictsAr: string[] = [];

  for (const item of FOOD_SAFETY_LIST) {
    if (item.status === "toxic") {
      const tokens = extractHazardTokens(item.nameAr, item.nameEn);
      if (tokens.some((tok) => ingLower.includes(tok))) {
        flaggedHazardsAr.push(`${item.nameAr}: ${item.descAr}`);
      }
    }
  }

  for (const allergy of input.knownAllergiesAr || []) {
    const token = allergy.trim().toLowerCase();
    if (token.length >= 2 && ingLower.includes(token)) {
      allergyConflictsAr.push(`تطابق مع حساسية مسجلة في ملف الكلب: "${allergy}"`);
    }
  }

  const nutrition = calculateNutrition({
    weightKg: input.petWeightKg,
    activityFactor: input.activityFactor ?? 1.6,
    kcalPer100g: Math.max(100, Math.min(600, input.kcalPer100g)),
    mealsPerDay: 2
  });

  let safetyGrade: FoodEvaluationResult["safetyGrade"] = "suitable";
  let summaryAr = `مكونات الطعام مناسبة مبدئياً للوزن (${input.petWeightKg} كجم) بحصة مقترحة ~${nutrition.dailyGrams} جم/يوم (${nutrition.mer} سعرة). سجّل استجابة الكلب في المختبر لمتابعة التحمل الفعلي.`;

  if (flaggedHazardsAr.length > 0) {
    safetyGrade = "toxic_danger";
    summaryAr = `تحذير سلامة: تم رصد مكون سام/ممنوع (${flaggedHazardsAr.length}) — لا يُقدّم للكلب!`;
  } else if (allergyConflictsAr.length > 0) {
    safetyGrade = "caution_allergy_match";
    summaryAr = `تنبيه حساسية فردية: ورد مكون يطابق سجل الحساسية المسجل لدى الكلب؛ يُرجى تجنبه أو مراجعة الطبيب البيطري.`;
  }

  return {
    safetyGrade,
    dailyCaloriesMer: nutrition.mer,
    recommendedDailyGrams: nutrition.dailyGrams,
    flaggedHazardsAr,
    allergyConflictsAr,
    summaryAr
  };
}

export type LifeTransitionStage =
  | "puppy_to_teen"
  | "new_home"
  | "new_baby"
  | "senior_care"
  | "heat_summer";

export function buildLifeTransitionPlan(stage: LifeTransitionStage, petName: string, weightKg: number) {
  const plans: Record<
    LifeTransitionStage,
    { titleAr: string; durationDays: number; hypothesisAr: string; interventionAr: string; stepsAr: string[] }
  > = {
    puppy_to_teen: {
      titleAr: `خطة انتقال المراهقة والانضباط — ${petName}`,
      durationDays: 14,
      hypothesisAr: "رفع التركيز العقلي وألعاب الشم يقلل فوضى مرحلة المراهقة واختبار الحدود.",
      interventionAr: "جلستا طاعة قصيرتان (5 د) + لعبة تفريغ عقلي يومياً قبل فترات الذروة.",
      stepsAr: [
        "الأيام 1–4: العودة لأساسيات المكافأة الفورية على الهدوء وتقليل الحرية غير المراقبة.",
        "الأيام 5–10: إضافة تمارين الترك (Leave It) والاستدعاء مع مشتت بسيط.",
        "الأيام 11–14: تقييم الثبات وإغلاق التجربة في مختبر السبب والنتيجة."
      ]
    },
    new_home: {
      titleAr: `تهيئة الانتقال إلى منزل جديد — ${petName}`,
      durationDays: 14,
      hypothesisAr: "نقل الروائح المألوفة وتثبيت مكان آمن يمنعان توتر التغيير المكاني.",
      interventionAr: "وضع بطانية الكلب القديمة وأدواته في زاوية هادئة قبل تفريغ الصناديق وتثبيت مواعيد الوجبات.",
      stepsAr: [
        "الأيام 1–3: تقليل الضوضاء واستكشاف المنزل غرفةً بغرفة بالمقود الهادئ.",
        "الأيام 4–9: تثبيت نقطة الإخراج والمشي في الحي الجديد بأوقات هادئة.",
        "الأيام 10–14: قياس جودة النوم والشهية مقارنة بخط الأساس."
      ]
    },
    new_baby: {
      titleAr: `بروتوكول التهيئة لقدوم طفل جديد — ${petName}`,
      durationDays: 21,
      hypothesisAr: "التعويد المبكر على الأصوات والحدود الإيجابية يمنع الغيرة أو الارتباك.",
      interventionAr: "فصل منطقة الطفل بحواجز مادية مريحة ومكافأة الهدوء عند سماع أصوات الأطفال.",
      stepsAr: [
        "الأسبوع 1: تهيئة الحدود المكانية وبوابة الأمان دون عزل قاسٍ.",
        "الأسبوع 2: ربط صوت الطفل بمكافآت هادئة على بساط الاسترخاء (Place).",
        "الأسبوع 3: مراجعة إشارات لغة الجسد يومياً وتسجيل التقدم."
      ]
    },
    senior_care: {
      titleAr: `تكييف رعاية الكلب كبير السن — ${petName} (${weightKg} كجم)`,
      durationDays: 14,
      hypothesisAr: "تجزئة المشي لحركات لطيفة مع سطح غير منزلق يحسّنان راحة المفاصل.",
      interventionAr: "3 نزهات قصيرة لطيفة (10–15 دقيقة) مع فرشة مريحة دافئة ودعم الترطيب.",
      stepsAr: [
        "الأيام 1–5: تقليل القفز والسلالم ومراقبة النهوض صباحاً.",
        "الأيام 6–10: تمارين شم ذهنية لطيفة بدل المجهود البدني الشاق.",
        "الأيام 11–14: مقارنة جودة الحركة والشهية مع الطبيب البيطري."
      ]
    },
    heat_summer: {
      titleAr: `بروتوكول الوقاية في ذروة الصيف والحرارة — ${petName}`,
      durationDays: 14,
      hypothesisAr: "نقل النزهات لما بعد الغروب والفجر مع تحفيز ذهني منزلي يحافظان على النشاط دون إجهاد حراري.",
      interventionAr: "مشي فجراً ومساءً فقط بعد اختبار حرارة الأسفلت باليد + ألعاب بحث داخل المنزل ظهراً.",
      stepsAr: [
        "الأيام 1–5: ضبط توقيت المشي وتجديد الماء البارد في محطتين.",
        "الأيام 6–10: استبدال اللعب الحركي السريع بألعاب الشم الداخلية نهاراً.",
        "الأيام 11–14: قياس التنفس والنشاط مقارنة بخط الأساس."
      ]
    }
  };

  return plans[stage];
}
