import { describe, it, expect } from "vitest";
import { runAiDogScanner, MODEL_VERSION } from "./scanner";
import { runScannerAccuracyBenchmark } from "./benchmark";
import { INITIAL_BREEDS } from "../breeds/data";
import { analyzeCanineBehavior } from "./behavior";
import { validateImageMagicBytes } from "../storage/objectStorage";
import { generateEthicalRecommendations } from "../recommendations/engine";
import { isTrustBadgeCurrentlyValid } from "../trust/badges";
import { formatLocalizedPrice } from "../i18n/localization";

describe("Canineverse Reliability, Safety & Localization Benchmarks", () => {
  it("abstains safely when visual evidence is insufficient", async () => {
    const res = await runAiDogScanner({
      observedTraits: { size: "unknown", coat: "unknown", ears: "floppy" }
    });
    expect(res.modelVersion).toBe(MODEL_VERSION);
    expect(res.abstained).toBe(true);
    expect(res.candidates).toEqual([]);
  });

  it("identifies clear morphological traits for curly coat hybrids and poodles", async () => {
    const res = await runAiDogScanner({
      observedTraits: { size: "medium", coat: "curly", ears: "floppy" }
    });
    expect(res.abstained).toBe(false);
    expect(res.candidates.length).toBeGreaterThan(0);
    expect(res.candidates[0].confidencePct).toBeGreaterThanOrEqual(55);
  });

  it("rejects spoofed image data URLs using magic-byte validation", () => {
    const fakePng = "data:image/png;base64,ZmFrZV90ZXN0X3BheWxvYWQ=";
    expect(validateImageMagicBytes(fakePng).valid).toBe(false);

    const validPngPrefix = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).toString("base64");
    expect(validateImageMagicBytes(`data:image/png;base64,${validPngPrefix}`).valid).toBe(true);
  });

  it("enforces privacy firewall excluding medical records from commercial recommendations", () => {
    const catalog = [
      { id: "p1", nameAr: "موزع ماء ذكي", category: "tech", price: 150, descAr: "ماء نقي" },
      { id: "p2", nameAr: "كرات تدريب", category: "training", price: 60, descAr: "طاقة عالية" }
    ];
    const out = generateEthicalRecommendations(
      { sizeCategory: "medium", climate: "hot", activityLevel: "high" },
      catalog
    );
    expect(out.privacyFirewall).toBe("medical_records_excluded");
    expect(out.recommendedProducts.length).toBe(2);
    expect(out.recommendedProducts[0].product.id).toBe("p1");
  });

  it("validates trust badge expiration and revocation accurately", () => {
    const base = {
      id: "tv-1",
      entityId: "prov-1",
      entityName: "Test Clinic",
      badgeType: "verified_vet" as const,
      certificateRef: "CERT-1",
      issuerAuthority: "Ministry",
      issuedAt: "2025-01-01",
      expiresAt: "2028-01-01",
      status: "active" as const
    };
    expect(isTrustBadgeCurrentlyValid(base, new Date("2026-06-01"))).toBe(true);
    expect(isTrustBadgeCurrentlyValid({ ...base, expiresAt: "2025-12-01" }, new Date("2026-06-01"))).toBe(false);
    expect(isTrustBadgeCurrentlyValid({ ...base, status: "revoked" }, new Date("2026-06-01"))).toBe(false);
  });

  it("formats prices across supported currencies accurately", () => {
    expect(formatLocalizedPrice(100, "SA")).toContain("ر.س");
    expect(formatLocalizedPrice(100, "SA", "en")).toBe("100 SAR");
    expect(formatLocalizedPrice(100, "AE")).toContain("د.إ");
    expect(formatLocalizedPrice(100, "EG")).toContain("ج.م");
    expect(formatLocalizedPrice(100, "US")).toContain("$");
    expect(formatLocalizedPrice(100, "UK")).toContain("£");
  });

  it("outputs English responses across AI Scanner and Behavior Analyzer when lang='en'", async () => {
    const scanEn = await runAiDogScanner({
      lang: "en",
      observedTraits: { size: "medium", coat: "curly", ears: "floppy" }
    });
    expect(scanEn.abstained).toBe(false);
    expect(scanEn.morphologicalSummaryAr).toContain("Morphological");
    expect(scanEn.disclaimerAr).toContain("AI Reliability Notice");

    const behEn = analyzeCanineBehavior({
      tailPosture: "high_stiff",
      earAndFace: "whale_eye_lip_lick",
      context: "handling_food",
      ageMonths: 24,
      lang: "en"
    });
    expect(behEn.stateTitleAr).toContain("High Arousal");
    expect(behEn.coachPlan3Days[0]).toContain("Day 1:");
  });

  it("maintains >=32 verified breeds and achieves 100% pass rate on accuracy & abstention benchmarks", async () => {
    expect(INITIAL_BREEDS.length).toBeGreaterThanOrEqual(32);
    const report = await runScannerAccuracyBenchmark({ probeLiveGemini: false });
    expect(report.passedCases).toBe(report.totalCases);
    expect(report.top3MatchRatePct).toBe(100);
    expect(report.safeAbstentionRatePct).toBe(100);
  });
});
