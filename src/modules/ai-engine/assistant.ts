import { z } from "zod";
import { calculateNutrition } from "../clinical/calculators";
import { localizeKnownDogField } from "../i18n/localization";

export const CompanionInputSchema = z.object({
  question: z.string().min(2).max(1000),
  lang: z.enum(["ar", "en"]).default("ar"),
  petContext: z
    .object({
      name: z.string(),
      breedLabel: z.string(),
      weightKg: z.number(),
      dob: z.string(),
      intelligenceSummaryAr: z.string().optional()
    })
    .optional()
});

export interface AiResponse {
  answerAr: string;
  confidenceNoteAr: string;
  emergencyRedirect: boolean;
  disclaimerAr: string;
  provider: "gemini_api" | "grounded_rules_engine";
}

const EMERGENCY_KEYWORDS = [
  "دم",
  "تشنج",
  "لا يتنفس",
  "ازرقاق",
  "سم",
  "شوكولاتة",
  "عنب",
  "انتفاخ بطن",
  "seizure",
  "bleeding",
  "poison",
  "bloat",
  "not breathing",
  "chocolate",
  "grape"
];

export async function runAiDogCompanion(raw: z.input<typeof CompanionInputSchema>): Promise<AiResponse> {
  const input = CompanionInputSchema.parse(raw);
  const en = input.lang === "en";
  const qLower = input.question.toLowerCase();
  const isEmergency = EMERGENCY_KEYWORDS.some((kw) => qLower.includes(kw));

  const disclaimerAr = en
    ? "Medical Notice: AI Companion provides care, nutrition, and training guidance grounded in your dog's profile. It does not diagnose medical conditions or prescribe medications."
    : "تنبيه طبي: المساعد الذكي يقدم إرشادات رعاية وتدريب وتغذية مبنية على ملف الكلب، ولا يشخص الأمراض أو يصف الأدوية ولا يغني عن الطبيب البيطري.";

  if (isEmergency) {
    return {
      answerAr: en
        ? "Potential veterinary emergency indicators detected. Please proceed immediately to the nearest emergency veterinary clinic and use our Clinical Toxicity & Symptom Triage tools."
        : "وردت مؤشرات قد ترتبط بحالة طوارئ بيطرية. يُرجى التوجه فوراً إلى أقرب عيادة طوارئ بيطرية أو استخدام حاسبة السمّية وفاحص الأعراض في قسم العيادة لتقدير الخطورة الأولية.",
      confidenceNoteAr: en
        ? "Immediate emergency escalation triggered by clinical safety keywords."
        : "تحويل فوري لوضع الطوارئ بناءً على الكلمات المفتاحية السريرية.",
      emergencyRedirect: true,
      disclaimerAr,
      provider: "grounded_rules_engine"
    };
  }

  const petName = input.petContext ? localizeKnownDogField(input.petContext.name, en ? "en" : "ar") : en ? "your dog" : "كلبك";
  const petBreed = input.petContext ? localizeKnownDogField(input.petContext.breedLabel, en ? "en" : "ar") : "";

  const apiKey = process.env.GEMINI_API_KEY;
  const petSummary = input.petContext
    ? en
      ? `Dog: ${petName} (${petBreed}), Weight ${input.petContext.weightKg} kg, DOB ${input.petContext.dob}.`
      : `الكلب: ${petName} (${petBreed})، الوزن ${input.petContext.weightKg} كجم، تاريخ الميلاد ${input.petContext.dob}. ${input.petContext.intelligenceSummaryAr ? `\nملخص السجل والأدلة: ${input.petContext.intelligenceSummaryAr}` : ""}`
    : en
      ? "No specific dog profile linked."
      : "لم يتم ربط ملف كلب محدد.";

  if (apiKey && apiKey.trim().length > 10) {
    try {
      const prompt = en
        ? `You are Canineverse Dog Care Companion (not a vet; never diagnose or prescribe). Dog profile: ${petSummary}. Owner question: ${input.question}. Reply concisely in English with vet safety caveats.`
        : `أنت مساعد Canineverse للعناية بالكلاب (لست طبيباً ولا تشخص أو تصف أدوية).\nبيانات الكلب: ${petSummary}\nسؤال المالك: ${input.question}\nأجب بالعربية بإيجاز عملي ومباشر مع تنبيه لاستشارة الطبيب البيطري في الأمور الصحية.`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.3, maxOutputTokens: 450 }
          })
        }
      );

      if (res.ok) {
        const json = await res.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (typeof text === "string" && text.trim()) {
          return {
            answerAr: text.trim(),
            confidenceNoteAr: en
              ? "Generated via Gemini API with veterinary safety guardrails."
              : "تم التوليد عبر بوابة Gemini المرتبطة بضوابط السلامة البيطرية.",
            emergencyRedirect: false,
            disclaimerAr,
            provider: "gemini_api"
          };
        }
      }
    } catch {
      // Fall back cleanly
    }
  }

  let answerAr = en
    ? `Regarding ${petName}: `
    : `بخصوص سؤالك حول (${petName}): `;

  if (qLower.includes("أكل") || qLower.includes("طعام") || qLower.includes("سعرات") || qLower.includes("وجب") || qLower.includes("food") || qLower.includes("eat") || qLower.includes("meal") || qLower.includes("kcal")) {
    const w = input.petContext?.weightKg || 15;
    const nut = calculateNutrition({ weightKg: w, activityFactor: 1.6, kcalPer100g: 365, mealsPerDay: 2 });
    answerAr += en
      ? `For ${w} kg with moderate adult activity, estimated daily intake is ~${nut.mer} kcal (~${nut.dailyGrams} g of standard 365 kcal/100g kibble split across 2 meals, with ~${nut.estimatedWaterMl} ml water).`
      : `لوزن ${w} كجم بنشاط بالغ معتدل، يُقدّر الاحتياج اليومي بحوالي ${nut.mer} سعرة حرارية (~${nut.dailyGrams} جرام من الدراي فود القياسي يومياً مقسمة على وجبتين، مع نحو ${nut.estimatedWaterMl} مل ماء).`;
  } else if (qLower.includes("تدريب") || qLower.includes("نباح") || qLower.includes("عض") || qLower.includes("مشي") || qLower.includes("train") || qLower.includes("bark") || qLower.includes("walk")) {
    answerAr += en
      ? "Use short 5-minute positive reinforcement sessions with a clicker and reward calm behavior within 2 seconds. Avoid yelling or physical punishment as it raises stress."
      : "اعتمد جلسات قصيرة (5 دقائق) بالتعزيز الإيجابي والـ Clicker، وكافئ السلوك الهادئ فوراً خلال ثانيتين. تجنب الصراخ أو أدوات العقاب الجسدي لأنها ترفع التوتر.";
  } else {
    answerAr += en
      ? `${petSummary} Track weekly weight shifts, ensure fresh hydration, and log measurable changes inside the Digital Twin Lab.`
      : `${petSummary} يُنصح بمتابعة الوزن أسبوعياً، تجديد الماء النظيف، ومراجعة جدول التطعيمات المعتمد من طبيبك البيطري. (لتفعيل الإجابات التوليدية المتقدمة أضف GEMINI_API_KEY في ملف .env.local).`;
  }

  return {
    answerAr,
    confidenceNoteAr: en
      ? "Grounded guidance derived from clinical rules and registered dog records."
      : "توجيه مبني على قواعد البيانات المحلية وملف الكلب المسجل.",
    emergencyRedirect: false,
    disclaimerAr,
    provider: "grounded_rules_engine"
  };
}
