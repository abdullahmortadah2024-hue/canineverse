import { describe, it, expect } from "vitest";
import { runAiDogCompanion } from "./assistant";
import { runAiDogScanner } from "./scanner";
import { analyzeCanineBehavior } from "./behavior";

describe("AI Engine Guardrails, Scanner & Behavior Analyzer", () => {
  it("redirects emergency keywords immediately without diagnosing", async () => {
    const res = await runAiDogCompanion({
      question: "كلبي أكل شوكولاتة وعنده تشنج الآن",
      petContext: { name: "صقر", breedLabel: "سلوقي", weightKg: 21, dob: "2024-06-15" }
    });
    expect(res.emergencyRedirect).toBe(true);
    expect(res.disclaimerAr.length).toBeGreaterThan(10);
  });

  it("returns top 3 probabilistic candidates with DNA disclaimer from AI Dog Scanner", async () => {
    const res = await runAiDogScanner({
      observedTraits: { size: "medium", coat: "curly", ears: "floppy" }
    });
    expect(res.candidates.length).toBe(3);
    expect(res.candidates[0].breedId).toBe("poodle");
    expect(res.disclaimerAr).toContain("DNA");
  });

  it("detects high-arousal warning signs in behavior analyzer", () => {
    const res = awaitPromiseOrSync();
    expect(res.riskLevel).toBe("high_arousal_warning");
    expect(res.coachPlan3Days.length).toBe(3);
  });
});

function awaitPromiseOrSync() {
  return analyzeCanineBehavior({
    tailPosture: "high_stiff",
    earAndFace: "whale_eye_lip_lick",
    context: "handling_food",
    ageMonths: 24
  });
}
