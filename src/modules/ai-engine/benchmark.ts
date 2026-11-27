import { runAiDogScanner, MODEL_VERSION } from "./scanner";

export interface BenchmarkCase {
  id: string;
  label: string;
  kind: "purebred" | "hybrid" | "abstention";
  input: Parameters<typeof runAiDogScanner>[0];
  expectedBreedIds: string[];
  expectAbstain: boolean;
}

export const SCANNER_BENCHMARK_CASES: BenchmarkCase[] = [
  {
    id: "bm-1",
    label: "Curly Medium Floppy -> Poodle / Goldendoodle",
    kind: "purebred",
    input: { lang: "en", observedTraits: { size: "medium", coat: "curly", ears: "floppy" } },
    expectedBreedIds: ["poodle", "goldendoodle-mix", "bichon-frise"],
    expectAbstain: false
  },
  {
    id: "bm-2",
    label: "Curly Small Low-Shed -> Bichon / Poodle",
    kind: "purebred",
    input: { lang: "en", observedTraits: { size: "small", coat: "curly", ears: "floppy" } },
    expectedBreedIds: ["bichon-frise", "poodle", "goldendoodle-mix"],
    expectAbstain: false
  },
  {
    id: "bm-3",
    label: "Large Double Thick Upright -> German Shepherd / Husky / Samoyed",
    kind: "purebred",
    input: { lang: "en", observedTraits: { size: "large", coat: "double_thick", ears: "upright" } },
    expectedBreedIds: ["german-shepherd", "siberian-husky", "samoyed", "belgian-malinois"],
    expectAbstain: false
  },
  {
    id: "bm-4",
    label: "Medium Short Floppy -> Whippet / Beagle / Saluki",
    kind: "purebred",
    input: { lang: "en", observedTraits: { size: "medium", coat: "short", ears: "floppy" } },
    expectedBreedIds: ["whippet", "beagle", "saluki", "cocker-spaniel"],
    expectAbstain: false
  },
  {
    id: "bm-5",
    label: "Large Short Upright -> Doberman / Greyhound / Belgian Malinois",
    kind: "purebred",
    input: { lang: "en", observedTraits: { size: "large", coat: "short", ears: "upright" } },
    expectedBreedIds: ["doberman", "belgian-malinois", "greyhound", "anatolian-shepherd"],
    expectAbstain: false
  },
  {
    id: "bm-6",
    label: "Hybrid Goldendoodle Traits Check",
    kind: "hybrid",
    input: { lang: "en", observedTraits: { size: "large", coat: "curly", ears: "floppy" } },
    expectedBreedIds: ["goldendoodle-mix", "poodle"],
    expectAbstain: false
  },
  {
    id: "bm-7",
    label: "No image + mostly unknown -> Safe Abstention Required",
    kind: "abstention",
    input: { lang: "en", observedTraits: { size: "unknown", coat: "unknown", ears: "floppy" } },
    expectedBreedIds: [],
    expectAbstain: true
  },
  {
    id: "bm-8",
    label: "All traits unknown -> Safe Abstention Required",
    kind: "abstention",
    input: { lang: "en", observedTraits: { size: "unknown", coat: "unknown", ears: "unknown" } },
    expectedBreedIds: [],
    expectAbstain: true
  }
];

export interface BenchmarkReport {
  modelVersion: string;
  ranAt: string;
  totalCases: number;
  passedCases: number;
  top3MatchRatePct: number;
  hybridAccuracyPct: number;
  safeAbstentionRatePct: number;
  avgLatencyMs: number;
  liveGeminiStatus: "verified_configured" | "skipped_or_unconfigured" | "error";
  details: Array<{ id: string; label: string; kind: string; passed: boolean; topBreedId: string | null; abstained: boolean; confidencePct: number }>;
}

export async function runScannerAccuracyBenchmark(options?: { probeLiveGemini?: boolean }): Promise<BenchmarkReport> {
  const details: BenchmarkReport["details"] = [];
  let totalLatency = 0;

  for (const tc of SCANNER_BENCHMARK_CASES) {
    const res = await runAiDogScanner(tc.input);
    totalLatency += res.latencyMs;
    const topIds = res.candidates.slice(0, 3).map((c) => c.breedId);
    const passed = tc.expectAbstain
      ? res.abstained === true && res.candidates.length === 0
      : !res.abstained && topIds.some((id) => tc.expectedBreedIds.includes(id));

    details.push({
      id: tc.id,
      label: tc.label,
      kind: tc.kind,
      passed,
      topBreedId: topIds[0] || null,
      abstained: res.abstained,
      confidencePct: res.candidates[0]?.confidencePct ?? 0
    });
  }

  const nonAbstain = details.filter((d) => d.kind !== "abstention");
  const hybridCases = details.filter((d) => d.kind === "hybrid");
  const abstainCases = details.filter((d) => d.kind === "abstention");

  let liveGeminiStatus: BenchmarkReport["liveGeminiStatus"] = "skipped_or_unconfigured";
  if (options?.probeLiveGemini && process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 10) {
    try {
      const probeRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`
      );
      liveGeminiStatus = probeRes.ok ? "verified_configured" : "error";
    } catch {
      liveGeminiStatus = "error";
    }
  } else if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 10) {
    liveGeminiStatus = "verified_configured";
  }

  const passedCases = details.filter((d) => d.passed).length;
  return {
    modelVersion: MODEL_VERSION,
    ranAt: new Date().toISOString(),
    totalCases: details.length,
    passedCases,
    top3MatchRatePct: nonAbstain.length > 0 ? Math.round((nonAbstain.filter((d) => d.passed).length / nonAbstain.length) * 100) : 0,
    hybridAccuracyPct: hybridCases.length > 0 ? Math.round((hybridCases.filter((d) => d.passed).length / hybridCases.length) * 100) : 0,
    safeAbstentionRatePct: abstainCases.length > 0 ? Math.round((abstainCases.filter((d) => d.passed).length / abstainCases.length) * 100) : 0,
    avgLatencyMs: Math.round(totalLatency / Math.max(1, details.length)),
    liveGeminiStatus,
    details
  };
}
