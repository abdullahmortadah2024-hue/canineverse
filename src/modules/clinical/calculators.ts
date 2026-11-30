import { z } from "zod";

export const CLINICAL_SOURCES = {
  merck: {
    title: "Merck Veterinary Manual — Chocolate Toxicosis",
    url: "https://www.merckvetmanual.com/toxicology/food-hazards/chocolate-toxicosis-in-animals",
    lastReviewedAt: "2026-11-30"
  },
  aaha: {
    title: "AAHA Canine Vaccination Guidelines (Core vs. Noncore/Annual Boosters)",
    url: "https://www.aaha.org/resources/2022-aaha-canine-vaccination-guidelines/recommendations-for-core-and-noncore-vaccines/",
    lastReviewedAt: "2026-11-30"
  },
  wsava: {
    title: "WSAVA Global Nutrition Guidelines (RER/MER)",
    url: "https://wsava.org/global-guidelines/global-nutrition-guidelines/",
    lastReviewedAt: "2026-11-30"
  }
} as const;

export const CHOCOLATE_PROFILES = {
  white: { nameAr: "شوكولاتة بيضاء", nameEn: "White Chocolate", minMgPerG: 0.005, maxMgPerG: 0.02 },
  milk: { nameAr: "شوكولاتة بالحليب", nameEn: "Milk Chocolate", minMgPerG: 1.5, maxMgPerG: 2.4 },
  dark55: { nameAr: "داكنة متوسطة 50%-60%", nameEn: "Semi-Sweet / Dark (50-60%)", minMgPerG: 4.5, maxMgPerG: 6.5 },
  dark75: { nameAr: "داكنة عالية الكاكاو 70%-85%", nameEn: "Dark Chocolate (70-85%)", minMgPerG: 7.0, maxMgPerG: 11.5 },
  baking: { nameAr: "شوكولاتة خام للخبز", nameEn: "Unsweetened Baking Chocolate", minMgPerG: 13.0, maxMgPerG: 16.5 },
  cocoa: { nameAr: "بودرة كاكاو جافة", nameEn: "Dry Cocoa Powder", minMgPerG: 22.0, maxMgPerG: 28.5 }
} as const;

export const ToxicityInputSchema = z.object({
  weightKg: z.number().min(0.5).max(110),
  grams: z.number().min(1).max(2000),
  chocolateType: z.enum(["white", "milk", "dark55", "dark75", "baking", "cocoa"]),
  timeWindow: z.enum(["under1", "1to4", "over4", "unknown"]).default("under1")
});

export type ToxicityInput = z.infer<typeof ToxicityInputSchema>;

export interface ToxicityAssessment {
  minMgPerKg: number;
  maxMgPerKg: number;
  severity: "low_monitor" | "mild_gi" | "cardiotoxic" | "critical_seizure";
  badgeAr: string;
  badgeEn: string;
  adviceAr: string;
  adviceEn: string;
  timeGuidanceAr: string;
  timeGuidanceEn: string;
  disclaimerAr: string;
  disclaimerEn: string;
  source: string;
  lastReviewedAt: string;
}

export function calculateChocolateToxicity(rawInput: ToxicityInput): ToxicityAssessment {
  const input = ToxicityInputSchema.parse(rawInput);
  const profile = CHOCOLATE_PROFILES[input.chocolateType];
  const minMgPerKg = Number(((input.grams * profile.minMgPerG) / input.weightKg).toFixed(1));
  const maxMgPerKg = Number(((input.grams * profile.maxMgPerG) / input.weightKg).toFixed(1));

  let severity: ToxicityAssessment["severity"];
  let badgeAr: string;
  let badgeEn: string;
  let adviceAr: string;
  let adviceEn: string;

  if (maxMgPerKg < 20) {
    severity = "low_monitor";
    badgeAr = "أقل من العتبة الحادة (<20 mg/kg)";
    badgeEn = "Below Acute Threshold (<20 mg/kg)";
    adviceAr = "أقل من عتبة السمية المذكورة في دليل ميرك، لكن لا تستبعد الخطر إذا احتوى المنتج على زبيب أو زيليتول أو دهوناً عالية.";
    adviceEn = "Below Merck mild toxicity threshold, yet never rule out risk if raisins, macadamia, or xylitol are present.";
  } else if (maxMgPerKg < 40) {
    severity = "mild_gi";
    badgeAr = "أعراض هضمية محتملة (20-40 mg/kg)";
    badgeEn = "Mild GI Signs Expected (20-40 mg/kg)";
    adviceAr = "قد تظهر علامات قيء وإسهال وقلق. تواصل مع الطبيب البيطري فوراً للتقييم.";
    adviceEn = "Mild-to-moderate GI signs (vomiting, diarrhea, restlessness) expected. Contact a veterinarian promptly.";
  } else if (maxMgPerKg < 60) {
    severity = "cardiotoxic";
    badgeAr = "سمّية قلبية محتملة (40-60 mg/kg)";
    badgeEn = "Cardiotoxic Range (40-60 mg/kg)";
    adviceAr = "خطر تسارع واضطراب ضربات القلب. يلزم التوجه الفوري للعيادة البيطرية.";
    adviceEn = "Tachycardia and arrhythmias may develop. Immediate veterinary evaluation required.";
  } else {
    severity = "critical_seizure";
    badgeAr = "خطر تشنجات وحرج (>=60 mg/kg)";
    badgeEn = "Seizure & Critical Risk (>=60 mg/kg)";
    adviceAr = "جرعة عالية الخطورة قد تسبب تشنجات عصبية واضطراباً قلبياً حاداً. توجّه فوراً لأقرب طوارئ بيطرية.";
    adviceEn = "High risk of seizures and severe cardiac toxicity. Go to emergency veterinary care immediately.";
  }

  const timeMap = {
    under1: "نافذة التدخل المبكر (<1 ساعة): الاتصال السريع بالبيطري مهم جداً لتقييم إزالة السمية تحت إشراف طبي.",
    "1to4": "من 1 إلى 4 ساعات: الامتصاص الهضمي نشط؛ قد يوصي الطبيب بالفحم النشط والمراقبة القلبية.",
    over4: "أكثر من 4 ساعات: راقب أي لهاث أو ارتعاش وتوجّه للفحص السريري.",
    unknown: "زمن الابتلاع غير معروف: تعامل بحذر واستشر الطبيب فوراً عند أي علامة غير طبيعية."
  };

  const timeMapEn = {
    under1: "Early window (<1 hr): Prompt veterinary contact is critical to assess medically supervised decontamination.",
    "1to4": "1–4 hours: GI absorption is active; vet may recommend activated charcoal and cardiac monitoring.",
    over4: "Over 4 hours: Monitor closely for panting, tremors, or agitation and seek clinical evaluation.",
    unknown: "Unknown ingestion time: Treat cautiously and consult a veterinarian immediately if any signs appear."
  };

  return {
    minMgPerKg,
    maxMgPerKg,
    severity,
    badgeAr,
    badgeEn,
    adviceAr,
    adviceEn,
    timeGuidanceAr: timeMap[input.timeWindow],
    timeGuidanceEn: timeMapEn[input.timeWindow],
    disclaimerAr: "تقدير إرشادي فقط وليس تشخيصاً بيطرياً مؤكداً.",
    disclaimerEn: "Educational estimate only; not a definitive veterinary diagnosis.",
    source: CLINICAL_SOURCES.merck.title,
    lastReviewedAt: CLINICAL_SOURCES.merck.lastReviewedAt
  };
}

export const NutritionInputSchema = z.object({
  weightKg: z.number().min(0.5).max(110),
  activityFactor: z.number().min(0.8).max(5.0),
  kcalPer100g: z.number().min(40).max(600),
  mealsPerDay: z.number().int().min(1).max(6).default(2)
});

export function calculateNutrition(raw: z.infer<typeof NutritionInputSchema>) {
  const input = NutritionInputSchema.parse(raw);
  const rer = Math.round(70 * Math.pow(input.weightKg, 0.75));
  const mer = Math.round(rer * input.activityFactor);
  const dailyGrams = Math.round((mer / input.kcalPer100g) * 100);
  const perMealGrams = Math.round(dailyGrams / input.mealsPerDay);
  const estimatedWaterMl = Math.round(input.weightKg * 60);

  return {
    rer,
    mer,
    dailyGrams,
    perMealGrams,
    estimatedWaterMl,
    assumptionNoteAr: "تقدير أولي يفترض درجة جسم طبيعية (BCS 4-5/9)؛ يُعدّل حسب الحالة الصحية وتوجيه الطبيب.",
    assumptionNoteEn: "Initial estimate assuming ideal Body Condition Score (BCS 4-5/9); adjust per clinical guidance.",
    source: CLINICAL_SOURCES.wsava.title,
    lastReviewedAt: CLINICAL_SOURCES.wsava.lastReviewedAt
  };
}

export const PuppyWeightSchema = z.object({
  ageWeeks: z.number().min(6).max(52),
  currentWeightKg: z.number().min(0.3).max(70),
  sizeCategory: z.enum(["small", "medium", "large", "giant"])
});

export function predictPuppyAdultWeight(raw: z.infer<typeof PuppyWeightSchema>) {
  const input = PuppyWeightSchema.parse(raw);
  const curves = {
    small: { halfWeek: 13, adultWeek: 38 },
    medium: { halfWeek: 16, adultWeek: 48 },
    large: { halfWeek: 19, adultWeek: 58 },
    giant: { halfWeek: 22, adultWeek: 74 }
  } as const;
  const cfg = curves[input.sizeCategory];
  const fraction = Math.min(
    0.99,
    Math.max(0.12, 1 / (1 + Math.exp(-(input.ageWeeks - cfg.halfWeek) / (cfg.adultWeek * 0.16))))
  );
  const estimated = input.currentWeightKg / fraction;
  return {
    minAdultKg: Number((estimated * 0.9).toFixed(1)),
    maxAdultKg: Number((estimated * 1.1).toFixed(1)),
    estimatedKg: Number(estimated.toFixed(1)),
    disclaimerAr: "تقدير تقريبي غير خطي يعتمد على متوسط منحنى النمو للفئة.",
    disclaimerEn: "Approximate non-linear growth curve estimate based on breed size category."
  };
}

export interface VaccineMilestone {
  weeks: number;
  dueDateIso: string;
  core: boolean;
  titleAr: string;
  titleEn: string;
  detailsAr: string;
  detailsEn: string;
}

export function generateAaha2024Schedule(dobIso: string, lifestyle: "standard" | "high_exposure"): {
  milestones: VaccineMilestone[];
  source: string;
  sourceUrl: string;
  lastReviewedAt: string;
  disclaimerAr: string;
  disclaimerEn: string;
} {
  const dob = new Date(dobIso);
  if (Number.isNaN(dob.getTime())) {
    throw new Error("INVALID_DOB");
  }
  const addWeeks = (w: number) => new Date(dob.getTime() + w * 7 * 86400000).toISOString().split("T")[0];

  const milestones: VaccineMilestone[] = [
    {
      weeks: 6,
      dueDateIso: addWeeks(6),
      core: true,
      titleAr: "الجرعة 1 من اللقاح المركب الأساسي DHPP (6–8 أسابيع)",
      titleEn: "Core DHPP Dose 1 (6–8 Weeks)",
      detailsAr: "تكرر كل 2–4 أسابيع حتى عمر 16 أسبوعاً أو أكثر لتجاوز تداخل أجسام الأم المناعية.",
      detailsEn: "Repeat every 2–4 weeks until 16+ weeks of age to overcome maternal antibody interference."
    },
    {
      weeks: 10,
      dueDateIso: addWeeks(10),
      core: true,
      titleAr: "الجرعة 2 من DHPP + الجرعة 1 لليبتوسبيرا (بروتوكول منفصل)",
      titleEn: "DHPP Dose 2 + Leptospirosis Dose 1 (Separate Boosters)",
      detailsAr: "توصي AAHA بالليبتوسبيرا بجرعتين أوليتين (بينهما 2–4 أسابيع) ثم تعزيز سنوي لاحقاً، بخلاف DHPP الذي يُعزز عادةً كل 3 سنوات بعد السلسلة الأولية.",
      detailsEn: "Per AAHA guidelines, Leptospirosis starts with 2 initial doses (2–4 weeks apart) and later boosts annually, whereas adult DHPP boosts are typically every 3 years."
    },
    {
      weeks: 14,
      dueDateIso: addWeeks(14),
      core: true,
      titleAr: "الجرعة 3 من DHPP + الجرعة 2 لليبتوسبيرا + داء الكلب (Rabies)",
      titleEn: "DHPP Dose 3 + Leptospirosis Dose 2 + Rabies",
      detailsAr: "توقيت داء الكلب والالتزام بالتجديد (سنوي أو كل 3 سنوات) يخضعان للوائح البلد الصادرة والمنتج البيطري المعتمد.",
      detailsEn: "Rabies timing and renewal interval (1- or 3-year) depend strictly on local regulations and approved vaccine product labeling."
    },
    {
      weeks: 52,
      dueDateIso: addWeeks(52),
      core: true,
      titleAr: "المراجعة الداعمة (6–12 شهراً) ثم التفريق بين جدول 3 سنوات (DHPP) والسنوي (Lepto)",
      titleEn: "Primary 6–12 Month Booster, Then Vet Split Schedule",
      detailsAr: "تذكير يراجعه الطبيب البيطري: بعد التعزيز الأول، يكون DHPP الأساسي عادةً كل 3 سنوات بينما الليبتوسبيرا سنوي حسب التعرض وتوجيه الطبيب.",
      detailsEn: "Vet-reviewed reminder: following the primary booster, core DHPP is typically boosted every 3 years while Leptospirosis boosters remain annual."
    }
  ];

  if (lifestyle === "high_exposure") {
    milestones.splice(2, 0, {
      weeks: 12,
      dueDateIso: addWeeks(12),
      core: false,
      titleAr: "لقاحات التعرض غير الأساسية: السعال الديكي (Bordetella) وإنفلونزا الكلاب",
      titleEn: "Exposure-Based Noncore: Bordetella & Canine Influenza",
      detailsAr: "تُقيَّم حسب مخالطة الحدائق والفندقة ونصيحة الطبيب البيطري.",
      detailsEn: "Evaluated by your veterinarian based on boarding, grooming, or dog-park exposure."
    });
  }

  return {
    milestones,
    source: CLINICAL_SOURCES.aaha.title,
    sourceUrl: CLINICAL_SOURCES.aaha.url,
    lastReviewedAt: CLINICAL_SOURCES.aaha.lastReviewedAt,
    disclaimerAr:
      "تذكير إرشادي فقط يراجعه الطبيب البيطري بحسب التاريخ الصحي ونوع اللقاح والبلد (لا يمثل وصفة موحدة لكل كلب). لاحظ أن تعزيز DHPP الأساسي عادةً كل 3 سنوات بينما الليبتوسبيرا سنوي.",
    disclaimerEn:
      "Veterinarian-reviewed reminder only, tailored to health history, vaccine brand, and country law. Note AAHA distinguishes core DHPP (typically 3-year adult boosters) from Leptospirosis (annual boosters)."
  };
}
