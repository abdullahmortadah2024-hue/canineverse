import { NextResponse } from "next/server";
import { db } from "@/db";
import { aiEvalLogs } from "@/db/schema";
import { analyzeCanineBehavior } from "@/modules/ai-engine/behavior";
import { checkRateLimit } from "@/modules/security/rateLimit";
import { getSession } from "@/modules/auth/session";
import { verifyPetWriteAccess } from "@/modules/auth/petAccess";
import { recordEvidenceNode } from "@/modules/intelligence/evidenceGraph";

export async function POST(req: Request) {
  try {
    const ipKey = req.headers.get("x-forwarded-for") || "local-behavior";
    const rate = checkRateLimit(`ai:behavior:${ipKey}`, 25, 60_000);
    if (!rate.allowed) {
      return NextResponse.json({ error: "تم تجاوز الحد المسموح لتحليل السلوك (25/دقيقة)." }, { status: 429 });
    }

    const body = await req.json();
    const start = Date.now();
    const result = analyzeCanineBehavior(body);
    const latencyMs = Math.max(1, Date.now() - start);
    const evalId = `eval-${crypto.randomUUID()}`;

    await db.insert(aiEvalLogs).values({
      id: evalId,
      feature: "behavior",
      modelVersion: "canineverse-behavior-v2.0",
      confidencePct: result.confidencePct,
      abstained: false,
      latencyMs,
      estimatedCostUsd: 0,
      createdAt: new Date().toISOString()
    });

    let linkedEvidenceNodeId: string | null = null;
    if (typeof body?.petId === "string" && body.petId.trim()) {
      const session = await getSession();
      const access = await verifyPetWriteAccess(body.petId, session);
      if (access.authorized) {
        // Strictly logged as 'inferred' — AI inference never masquerades as observed/validated fact
        const node = await recordEvidenceNode({
          petId: body.petId,
          domain: "behavior",
          sourceType: "ai_behavior",
          sourceRefId: evalId,
          summaryAr: `${result.stateTitleAr} — ${result.interpretationAr}`,
          context: {
            tailPosture: body.tailPosture,
            earAndFace: body.earAndFace,
            context: body.context,
            riskLevel: result.riskLevel
          },
          confidencePct: result.confidencePct,
          createdByUserId: session?.userId || null,
          actorRole: session?.role || "ai_behavior"
        });
        linkedEvidenceNodeId = node.id;
      }
    }

    return NextResponse.json({
      ...result,
      epistemicTier: "inferred",
      linkedEvidenceNodeId
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "بيانات السلوك غير صالحة" },
      { status: 400 }
    );
  }
}
