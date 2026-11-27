import { NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { db } from "@/db";
import { pets, aiEvalLogs } from "@/db/schema";
import { getSession } from "@/modules/auth/session";
import { runAiDogCompanion } from "@/modules/ai-engine/assistant";
import { checkRateLimit } from "@/modules/security/rateLimit";
import { buildIndividualIntelligenceSnapshot } from "@/modules/intelligence/individualLearning";

export async function POST(req: Request) {
  try {
    const ipKey = req.headers.get("x-forwarded-for") || "local-companion";
    const rate = checkRateLimit(`ai:companion:${ipKey}`, 30, 60_000);
    if (!rate.allowed) {
      return NextResponse.json({ error: "تم تجاوز الحد المسموح للطلبات (30 طلب/دقيقة)." }, { status: 429 });
    }

    const body = await req.json();
    const { question, petId, lang } = body as { question: string; petId?: string; lang?: "ar" | "en" };
    if (!question || typeof question !== "string" || question.trim().length < 2) {
      return NextResponse.json({ error: lang === "en" ? "Please enter a clear question." : "أدخل سؤالاً واضحاً" }, { status: 400 });
    }

    let petContext: { name: string; breedLabel: string; weightKg: number; dob: string; intelligenceSummaryAr?: string } | undefined;
    const session = await getSession();
    if (session && petId) {
      const rows = await db
        .select()
        .from(pets)
        .where(and(eq(pets.id, petId), eq(pets.ownerId, session.userId)))
        .limit(1);
      if (rows[0]) {
        const snap = await buildIndividualIntelligenceSnapshot(rows[0].id);
        petContext = {
          name: rows[0].name,
          breedLabel: rows[0].breedLabel,
          weightKg: rows[0].weightKg,
          dob: rows[0].dob,
          intelligenceSummaryAr: snap?.promptContextSummaryAr
        };
      }
    }

    const t0 = Date.now();
    const result = await runAiDogCompanion({
      question: question.trim(),
      lang: lang === "en" ? "en" : "ar",
      petContext
    });
    const latencyMs = Math.max(1, Date.now() - t0);

    await db.insert(aiEvalLogs).values({
      id: `eval-${crypto.randomUUID()}`,
      feature: "companion",
      modelVersion: result.provider === "gemini_api" ? "gemini-2.5-flash" : "grounded-rules-v2",
      confidencePct: result.emergencyRedirect ? 95 : 84,
      abstained: false,
      latencyMs,
      estimatedCostUsd: result.provider === "gemini_api" ? 0.0008 : 0.0001,
      createdAt: new Date().toISOString()
    });

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "AI Companion error" },
      { status: 400 }
    );
  }
}
