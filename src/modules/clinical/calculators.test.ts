import { describe, it, expect } from "vitest";
import {
  calculateChocolateToxicity,
  calculateNutrition,
  predictPuppyAdultWeight,
  generateAaha2024Schedule
} from "./calculators";

describe("Clinical Calculators (Merck / WSAVA / AAHA 2024)", () => {
  it("computes Merck methylxanthine dosage range and classifies 40-60 mg/kg as cardiotoxic", () => {
    const res = calculateChocolateToxicity({
      weightKg: 10,
      grams: 50,
      chocolateType: "dark75",
      timeWindow: "under1"
    });
    expect(res.minMgPerKg).toBe(35);
    expect(res.maxMgPerKg).toBe(57.5);
    expect(res.severity).toBe("cardiotoxic");
  });

  it("flags >=60 mg/kg as critical seizure risk", () => {
    const res = calculateChocolateToxicity({
      weightKg: 5,
      grams: 30,
      chocolateType: "baking",
      timeWindow: "1to4"
    });
    expect(res.minMgPerKg).toBeGreaterThanOrEqual(60);
    expect(res.severity).toBe("critical_seizure");
  });

  it("calculates RER/MER daily grams and water correctly", () => {
    const res = calculateNutrition({
      weightKg: 20,
      activityFactor: 1.6,
      kcalPer100g: 365,
      mealsPerDay: 2
    });
    expect(res.rer).toBe(662);
    expect(res.mer).toBe(1059);
    expect(res.dailyGrams).toBe(290);
    expect(res.perMealGrams).toBe(145);
  });

  it("predicts puppy adult weight non-linearly by size bracket", () => {
    const small = predictPuppyAdultWeight({ ageWeeks: 14, currentWeightKg: 3, sizeCategory: "small" });
    const giant = predictPuppyAdultWeight({ ageWeeks: 14, currentWeightKg: 12, sizeCategory: "giant" });
    expect(small.estimatedKg).toBeLessThan(8);
    expect(giant.estimatedKg).toBeGreaterThan(30);
  });

  it("distinguishes DHPP (3-year adult booster) from Leptospirosis (annual) with AAHA source URL", () => {
    const sched = generateAaha2024Schedule("2026-09-01", "high_exposure");
    expect(sched.sourceUrl).toContain("aaha.org");
    expect(sched.milestones.some((m) => m.titleAr.includes("DHPP") && m.core)).toBe(true);
    expect(sched.milestones.some((m) => !m.core)).toBe(true);
    expect(sched.disclaimerEn).toContain("3-year");
  });
});
