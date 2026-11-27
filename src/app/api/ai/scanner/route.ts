import { NextResponse } from "next/server";
import { db } from "@/db";
import { aiEvalLogs } from "@/db/schema";
import { runAiDogScanner } from "@/modules/ai-engine/scanner";
import { checkRateLimit } from "@/modules/security/rateLimit";

export async function POST(req: Request) {
  try {
    const ipKey = req.headers.get("x-forwarded-for") || "local-scanner";
    const rate = checkRateLimit(`ai:scanner:${ipKey}`, 20, 60_000);
    if (!rate.allowed) {
      return NextResponse.json({ error: "تم تجاوز الحد المسموح لفحص الصور (20 فحص/دقيقة)." }, { status: 429 });
    }

    const body = await req.json();
    const result = await runAiDogScanner(body);

    await db.insert(aiEvalLogs).values({
      id: `eval-${crypto.randomUUID()}`,
      feature: "scanner",
      modelVersion: result.modelVersion,
      confidencePct: result.candidates[0]?.confidencePct ?? 0,
      abstained: result.abstained,
      latencyMs: Math.max(1, result.latencyMs),
      estimatedCostUsd: result.estimatedCostUsd,
      createdAt: new Date().toISOString()
    });

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "فشل تحليل الصورة أو السمات" },
      { status: 400 }
    );
  }
}
