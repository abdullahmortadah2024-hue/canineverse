import { describe, it, expect } from "vitest";
import { resolveInitialEpistemicTier, evaluateValidationEligibility } from "./evidenceGraph";
import { computeOutcomeAssessment } from "./experiments";
import { aggregateAnonymizedCohortPriors, detectBaselineDeviations } from "./individualLearning";
import { evaluateDogFoodTolerance, buildLifeTransitionPlan } from "./researchAndFood";
import { evaluateSocialCompatibility } from "./socialCompatibility";

describe("Canineverse Intelligence Core — Epistemic & Causal Safeguards", () => {
  it("never lets AI inference masquerade as observed or validated facts", () => {
    expect(resolveInitialEpistemicTier("ai_behavior")).toBe("inferred");
    expect(resolveInitialEpistemicTier("ai_companion")).toBe("inferred");
    expect(resolveInitialEpistemicTier("owner")).toBe("observed");
    expect(resolveInitialEpistemicTier("verified_vet")).toBe("validated");
  });

  it("refuses causal validation when confounding factors are present (correlation != causation)", () => {
    const out = computeOutcomeAssessment({
      observations: [
        { phase: "baseline_pre", scoreScale1To10: 4 },
        { phase: "post_outcome", scoreScale1To10: 8 },
        { phase: "post_outcome", scoreScale1To10: 9 }
      ],
      confounders: ["تبديل دواء أو مكمل"],
      expertSigned: true
    });
    expect(out.outcomeStatus).toBe("improved");
    expect(out.causalConfidence).toBe("low_confounded");
    expect(out.promotedTier).toBe("observed");
  });

  it("promotes to validated only with repeated post measurements and zero confounders", () => {
    const singlePost = computeOutcomeAssessment({
      observations: [
        { phase: "baseline_pre", scoreScale1To10: 4 },
        { phase: "post_outcome", scoreScale1To10: 8 }
      ],
      confounders: [],
      expertSigned: false
    });
    expect(singlePost.causalConfidence).toBe("moderate_correlational");
    expect(singlePost.promotedTier).toBe("observed");

    const repeatedClean = computeOutcomeAssessment({
      observations: [
        { phase: "baseline_pre", scoreScale1To10: 4 },
        { phase: "post_outcome", scoreScale1To10: 8 },
        { phase: "post_outcome", scoreScale1To10: 8 }
      ],
      confounders: [],
      expertSigned: false
    });
    expect(repeatedClean.causalConfidence).toBe("high_repeated_validated");
    expect(repeatedClean.promotedTier).toBe("validated");
    expect(
      evaluateValidationEligibility({ repeatedMeasurements: 2, confoundersCount: 0, expertSigned: false }).eligible
    ).toBe(true);
  });

  it("suppresses small samples (<5) by default and excludes non-consenting/confounded dogs when cohort threshold is met", () => {
    const smallSamplePriors = aggregateAnonymizedCohortPriors({
      targetPetId: "pet-target",
      targetBreedId: "saluki",
      targetWeightKg: 21,
      consentingBaselines: [
        { petId: "pet-open-1", researchConsent: true, baselineWeightKg: 22 }
      ],
      allPets: [{ id: "pet-open-1", breedId: "saluki", weightKg: 22 }],
      completedExperiments: [
        { id: "e-open", petId: "pet-open-1", category: "training_protocol", interventionAr: "تدريب" }
      ],
      assessments: [{ experimentId: "e-open", outcomeStatus: "improved", causalConfidence: "high_repeated_validated" }]
    });
    expect(smallSamplePriors).toHaveLength(0);

    const priors = aggregateAnonymizedCohortPriors({
      targetPetId: "pet-target",
      targetBreedId: "saluki",
      targetWeightKg: 21,
      minSampleSize: 1,
      consentingBaselines: [
        { petId: "pet-private", researchConsent: false, baselineWeightKg: 21 },
        { petId: "pet-open-1", researchConsent: true, baselineWeightKg: 22 },
        { petId: "pet-open-conf", researchConsent: true, baselineWeightKg: 20 }
      ],
      allPets: [
        { id: "pet-private", breedId: "saluki", weightKg: 21 },
        { id: "pet-open-1", breedId: "saluki", weightKg: 22 },
        { id: "pet-open-conf", breedId: "saluki", weightKg: 20 }
      ],
      completedExperiments: [
        { id: "e-priv", petId: "pet-private", category: "food_change", interventionAr: "طعام سري" },
        { id: "e-open", petId: "pet-open-1", category: "training_protocol", interventionAr: "تدريب التهدئة بمسافة متدرجة" },
        { id: "e-conf", petId: "pet-open-conf", category: "food_change", interventionAr: "طعام ملتبس" }
      ],
      assessments: [
        { experimentId: "e-priv", outcomeStatus: "improved", causalConfidence: "high_repeated_validated" },
        { experimentId: "e-open", outcomeStatus: "improved", causalConfidence: "high_repeated_validated" },
        { experimentId: "e-conf", outcomeStatus: "improved", causalConfidence: "low_confounded" }
      ]
    });

    expect(priors).toHaveLength(1);
    expect(priors[0].category).toBe("training_protocol");
    expect(priors[0].improvedRatePct).toBe(100);
  });

  it("evaluates social compatibility based on weight disparity and evidence warnings", () => {
    const report = evaluateSocialCompatibility(
      {
        name: "صقر",
        breedLabel: "السلوقي",
        weightKg: 28,
        ageMonths: 24,
        socialThresholdMeters: 10,
        warningSignalsCount: 2,
        validatedCalmCount: 0
      },
      {
        name: "لولو",
        breedLabel: "بومرينيان",
        weightKg: 4,
        ageMonths: 14,
        socialThresholdMeters: 4,
        warningSignalsCount: 0,
        validatedCalmCount: 0
      },
      { hasKids: true, tightIndoorSpace: true }
    );

    expect(report.compatibilityScore).toBeLessThan(50);
    expect(report.riskTier).toBe("supervised_caution");
    expect(report.gradualIntroPlanDays).toHaveLength(3);
  });

  it("detects baseline weight drift and activity drops predictively", () => {
    const alerts = detectBaselineDeviations({
      petWeightKg: 25,
      walkMinutesToday: 15,
      baseline: { baselineWeightKg: 21, baselineActivityMin: 45, digestionBaseline: "normal" },
      assessments: [{ outcomeStatus: "worsened", deltaScore: -2 }],
      activeExperiments: []
    });
    expect(alerts.some((a) => a.id === "pred-weight-drift")).toBe(true);
    expect(alerts.some((a) => a.id === "pred-activity-drop")).toBe(true);
    expect(alerts.some((a) => a.id === "pred-worsened-outcome")).toBe(true);
  });

  it("flags toxic ingredients and recorded pet allergies in Dog Food Intelligence", () => {
    const toxic = evaluateDogFoodTolerance({
      foodNameAr: "بسكويت منزلي",
      ingredientsText: "دقيق + زبيب وعنب + عسل",
      kcalPer100g: 380,
      petWeightKg: 18,
      knownAllergiesAr: []
    });
    expect(toxic.safetyGrade).toBe("toxic_danger");

    const allergic = evaluateDogFoodTolerance({
      foodNameAr: "دراي فود بالدجاج",
      ingredientsText: "دجاج مجفف، أرز بني، زيت سلمون",
      kcalPer100g: 365,
      petWeightKg: 20,
      knownAllergiesAr: ["دجاج"]
    });
    expect(allergic.safetyGrade).toBe("caution_allergy_match");
    expect(allergic.recommendedDailyGrams).toBeGreaterThan(200);

    const plan = buildLifeTransitionPlan("heat_summer", "صقر", 21.8);
    expect(plan.stepsAr).toHaveLength(3);
  });
});
