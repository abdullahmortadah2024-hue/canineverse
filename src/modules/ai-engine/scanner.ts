import { z } from "zod";
import { INITIAL_BREEDS } from "../breeds/data";
import { validateImageMagicBytes } from "../storage/objectStorage";

export const MODEL_VERSION = "canineverse-scanner-v2.1";
export const CONFIDENCE_ABSTENTION_THRESHOLD = 55;

export const ScannerInputSchema = z.object({
  imageDataUrl: z.string().optional(),
  lang: z.enum(["ar", "en"]).default("ar"),
  observedTraits: z
    .object({
      size: z.enum(["small", "medium", "large", "unknown"]).default("medium"),
      coat: z.enum(["short", "medium", "curly", "double_thick", "unknown"]).default("medium"),
      ears: z.enum(["upright", "floppy", "half", "unknown"]).default("floppy")
    })
    .optional()
});

export interface ScannerCandidate {
  breedId: string;
  nameAr: string;
  nameEn: string;
  confidencePct: number;
  traitReasonAr: string;
}

export interface ScannerOutput {
  modelVersion: string;
  abstained: boolean;
  abstentionReasonAr?: string;
  candidates: ScannerCandidate[];
  morphologicalSummaryAr: string;
  provider: "gemini_vision" | "morphology_matcher";
  latencyMs: number;
  estimatedCostUsd: number;
  disclaimerAr: string;
}

export async function runAiDogScanner(raw: z.input<typeof ScannerInputSchema>): Promise<ScannerOutput> {
  const start = Date.now();
  const input = ScannerInputSchema.parse(raw);
  const en = input.lang === "en";

  if (input.imageDataUrl) {
    const imgCheck = validateImageMagicBytes(input.imageDataUrl);
    if (!imgCheck.valid) {
      throw new Error(imgCheck.error || "Invalid image");
    }
  }

  const disclaimerAr = en
    ? "AI Reliability Notice: Breed inference is probabilistic only; mixed-breed ancestry requires certified DNA testing."
    : "تنبيه موثوقية الذكاء الاصطناعي: التحليل احتمالي وتقديري فقط؛ تحديد النسب بدقة في السلالات المختلطة يتطلب اختبار DNA جيني معتمد.";

  const traits = input.observedTraits || { size: "medium", coat: "medium", ears: "floppy" };
  const unknownCount = [traits.size, traits.coat, traits.ears].filter((v) => v === "unknown").length;

  // Abstention Policy: Refuse confident classification if evidence is missing/insufficient
  if (!input.imageDataUrl && unknownCount >= 2) {
    return {
      modelVersion: MODEL_VERSION,
      abstained: true,
      abstentionReasonAr: en
        ? "Classification abstained due to insufficient visual evidence (no photo uploaded and most morphological traits are unknown)."
        : "تم رفض إصدار تصنيف سلالة بسبب نقص الأدلة البصرية (صورة غير مرفوعة ومعظم السمات غير محددة). أضف صورة واضحة أو حدد الحجم والفراء والأذن.",
      candidates: [],
      morphologicalSummaryAr: en ? "Insufficient evidence for a reliable prediction." : "الأدلة غير كافية لإعطاء نتيجة موثوقة.",
      provider: "morphology_matcher",
      latencyMs: Date.now() - start,
      estimatedCostUsd: 0,
      disclaimerAr
    };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey && apiKey.trim().length > 10 && input.imageDataUrl) {
    try {
      const [meta, base64] = input.imageDataUrl.split(",");
      const mimeType = meta.replace("data:", "").replace(";base64", "");
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: 'Analyze this dog image conservatively. Return ONLY JSON: {"abstained": boolean, "abstentionReasonAr": string, "summaryAr": string, "candidates": [{"breedEn": string, "breedAr": string, "confidencePct": number, "reasonAr": string}]}. If image is blurry or not a dog, set abstained=true.'
                  },
                  { inlineData: { mimeType, data: base64 } }
                ]
              }
            ],
            generationConfig: { temperature: 0.15, maxOutputTokens: 450 }
          })
        }
      );

      if (res.ok) {
        const json = await res.json();
        const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || "";
        const jsonMatch = rawText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          const topConf = Number(parsed?.candidates?.[0]?.confidencePct || 0);
          const abstained = Boolean(parsed.abstained) || topConf < CONFIDENCE_ABSTENTION_THRESHOLD;
          return {
            modelVersion: "gemini-2.5-flash",
            abstained,
            abstentionReasonAr: abstained ? String(parsed.abstentionReasonAr || "درجة الثقة البصرية أقل من الحد الأدنى المطلوب.") : undefined,
            candidates: abstained
              ? []
              : (parsed.candidates || []).slice(0, 3).map((c: Record<string, unknown>, idx: number) => ({
                  breedId: `vision-${idx}`,
                  nameAr: String(c.breedAr || c.breedEn),
                  nameEn: String(c.breedEn || "Candidate"),
                  confidencePct: Math.min(95, Math.max(20, Number(c.confidencePct) || 55)),
                  traitReasonAr: String(c.reasonAr || "سمات مورفولوجية مرئية")
                })),
            morphologicalSummaryAr: String(parsed.summaryAr || "تم الفحص عبر الرؤية الحاسوبية."),
            provider: "gemini_vision",
            latencyMs: Date.now() - start,
            estimatedCostUsd: 0.0008,
            disclaimerAr
          };
        }
      }
    } catch {
      // Fall through cleanly
    }
  }

  // Deterministic morphology evaluation across expanded verified registry
  const scored = INITIAL_BREEDS.map((b) => {
    let score = 40;
    const reasons: string[] = [];

    if (traits.size !== "unknown" && b.size === traits.size) {
      score += 24;
      reasons.push(en ? "Matching size class" : "تطابق فئة الحجم");
    }
    if (traits.coat === "curly" && (b.id.includes("poodle") || b.id === "bichon-frise" || b.id === "goldendoodle-mix")) {
      score += 26;
      reasons.push(en ? "Curly coat structure" : "فراء مجعد");
    } else if (
      traits.coat === "double_thick" &&
      ["siberian-husky", "german-shepherd", "pomeranian", "samoyed", "anatolian-shepherd", "australian-shepherd", "pembroke-corgi"].includes(b.id)
    ) {
      score += 24;
      reasons.push(en ? "Dense double coat" : "فراء مزدوج كثيف");
    } else if (traits.coat === "short" && b.coatTypeAr.includes("قصير")) {
      score += 22;
      reasons.push(en ? "Short smooth coat" : "فراء قصير أملس");
    } else if (traits.coat === "medium" && b.ratings.shedding >= 6) {
      score += 14;
    }

    if (
      traits.ears === "upright" &&
      [
        "german-shepherd",
        "siberian-husky",
        "belgian-malinois",
        "french-bulldog",
        "pomeranian",
        "shiba-inu",
        "canaan-dog",
        "doberman",
        "pembroke-corgi",
        "samoyed"
      ].includes(b.id)
    ) {
      score += 18;
      reasons.push(en ? "Erect upright ears" : "أذن منتصبة");
    } else if (
      traits.ears === "floppy" &&
      [
        "golden-retriever",
        "labrador-retriever",
        "beagle",
        "saluki",
        "dachshund",
        "poodle",
        "goldendoodle-mix",
        "bichon-frise",
        "whippet",
        "afghan-hound",
        "cavalier-spaniel",
        "cocker-spaniel",
        "rottweiler",
        "great-dane"
      ].includes(b.id)
    ) {
      score += 18;
      reasons.push(en ? "Drop / floppy ears" : "أذن متدلية");
    }

    return {
      breedId: b.id,
      nameAr: b.nameAr,
      nameEn: b.nameEn,
      confidencePct: Math.min(89, Math.max(20, score)),
      traitReasonAr: reasons.length ? reasons.join(" · ") : en ? "General trait match" : "تشابه عام"
    };
  })
    .sort((a, b) => b.confidencePct - a.confidencePct)
    .slice(0, 3);

  const abstained = (scored[0]?.confidencePct || 0) < CONFIDENCE_ABSTENTION_THRESHOLD;

  return {
    modelVersion: MODEL_VERSION,
    abstained,
    abstentionReasonAr: abstained
      ? en
        ? "Confidence is below 55% — upload a clearer photo for reliable breed estimation."
        : "نسبة الثقة أقل من 55% — يُفضّل إضافة صورة أوضح لتحديد السلالة."
      : undefined,
    candidates: abstained ? [] : scored,
    morphologicalSummaryAr: en
      ? `Morphological evaluation (${MODEL_VERSION}, top confidence: ${scored[0]?.confidencePct}%).`
      : `تقييم مورفولوجي للإصدار ${MODEL_VERSION} (نسبة الثقة القصوى: ${scored[0]?.confidencePct}%).`,
    provider: "morphology_matcher",
    latencyMs: Math.max(1, Date.now() - start),
    estimatedCostUsd: 0,
    disclaimerAr
  };
}
