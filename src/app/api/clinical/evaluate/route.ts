import { NextResponse } from "next/server";
import {
  calculateChocolateToxicity,
  calculateNutrition,
  predictPuppyAdultWeight,
  generateAaha2024Schedule
} from "@/modules/clinical/calculators";
import { checkRateLimit } from "@/modules/security/rateLimit";

export async function POST(req: Request) {
  try {
    const ipKey = req.headers.get("x-forwarded-for") || "local-clinic";
    const rate = checkRateLimit(`clinical:${ipKey}`, 120, 60_000);
    if (!rate.allowed) {
      return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
    }
    const body = await req.json();
    const { action, payload } = body as { action: string; payload: unknown };

    switch (action) {
      case "chocolate_toxicity":
        return NextResponse.json({ result: calculateChocolateToxicity(payload as never) });
      case "nutrition":
        return NextResponse.json({ result: calculateNutrition(payload as never) });
      case "puppy_weight":
        return NextResponse.json({ result: predictPuppyAdultWeight(payload as never) });
      case "aaha_vaccines": {
        const p = payload as { dobIso: string; lifestyle: "standard" | "high_exposure" };
        return NextResponse.json({ result: generateAaha2024Schedule(p.dobIso, p.lifestyle) });
      }
      default:
        return NextResponse.json({ error: "Unknown clinical tool" }, { status: 400 });
    }
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Validation failed" },
      { status: 400 }
    );
  }
}
