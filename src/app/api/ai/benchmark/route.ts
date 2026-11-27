import { NextResponse } from "next/server";
import { db } from "@/db";
import { aiEvalLogs, auditLogs } from "@/db/schema";
import { getSession } from "@/modules/auth/session";
import { assertRole } from "@/modules/auth/rbac";
import { runScannerAccuracyBenchmark } from "@/modules/ai-engine/benchmark";

export async function POST() {
  try {
    const session = await getSession();
    assertRole(session, ["admin", "verified_vet"]);

    const report = await runScannerAccuracyBenchmark({ probeLiveGemini: true });
    const now = new Date().toISOString();

    await db.insert(aiEvalLogs).values({
      id: `eval-bm-${crypto.randomUUID().slice(0, 8)}`,
      feature: "scanner",
      modelVersion: `${report.modelVersion}-benchmark`,
      confidencePct: report.top3MatchRatePct,
      abstained: report.safeAbstentionRatePct < 100,
      latencyMs: Math.max(1, report.avgLatencyMs),
      estimatedCostUsd: 0,
      createdAt: now
    });

    await db.insert(auditLogs).values({
      id: `aud-${crypto.randomUUID()}`,
      actorUserId: session!.userId,
      actorRole: session!.role,
      action: "AI_BENCHMARK_EXECUTED",
      targetType: "ai_model",
      targetId: report.modelVersion,
      detailsJson: JSON.stringify({
        passedCases: report.passedCases,
        totalCases: report.totalCases,
        top3MatchRatePct: report.top3MatchRatePct,
        safeAbstentionRatePct: report.safeAbstentionRatePct,
        liveGeminiStatus: report.liveGeminiStatus
      }),
      createdAt: now
    });

    return NextResponse.json(report);
  } catch (err) {
    const code = err instanceof Error && err.message === "UNAUTHORIZED" ? 401 : err instanceof Error && err.message.startsWith("FORBIDDEN") ? 403 : 400;
    return NextResponse.json({ error: err instanceof Error ? err.message : "Benchmark failed" }, { status: code });
  }
}
