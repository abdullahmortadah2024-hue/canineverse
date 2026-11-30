import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/modules/auth/session";
import { verifyPetWriteAccess } from "@/modules/auth/petAccess";
import { ensureAndUpdateBaselineProfile } from "@/modules/intelligence/experiments";
import { buildIndividualIntelligenceSnapshot } from "@/modules/intelligence/individualLearning";
import { linkEvidenceRelation, recordEvidenceNode, reviseEvidenceNode } from "@/modules/intelligence/evidenceGraph";

export async function GET(req: Request) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

    const url = new URL(req.url);
    const petId = url.searchParams.get("petId");
    if (!petId) return NextResponse.json({ error: "petId مطلوب" }, { status: 400 });

    const vetGrant = req.headers.get("x-vet-grant-token");
    const access = await verifyPetWriteAccess(petId, session, vetGrant);
    if (!access.authorized) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

    await ensureAndUpdateBaselineProfile(petId, session.userId, session.role);
    const snapshot = await buildIndividualIntelligenceSnapshot(petId);
    return NextResponse.json(snapshot, { headers: { "Cache-Control": "private, no-store" } });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load evidence snapshot" },
      { status: 500 }
    );
  }
}

const CreateOrReviseEvidenceSchema = z.object({
  petId: z.string().min(1),
  mode: z.enum(["create", "revise"]).default("create"),
  previousNodeId: z.string().optional(),
  domain: z.enum(["behavior", "nutrition", "health", "training", "social", "environment"]).default("behavior"),
  summaryAr: z.string().min(4).max(350),
  context: z.record(z.unknown()).optional(),
  relatedNodeId: z.string().optional(),
  relationType: z.enum(["precedes", "triggers", "confounds", "supports", "contradicts"]).optional(),
  promoteValidated: z.boolean().optional(),
  vetGrantToken: z.string().optional()
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const body = await req.json();
  const parsed = CreateOrReviseEvidenceSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "بيانات الدليل غير صالحة." }, { status: 400 });

  const access = await verifyPetWriteAccess(
    parsed.data.petId,
    session,
    parsed.data.vetGrantToken || req.headers.get("x-vet-grant-token")
  );
  if (!access.authorized) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const sourceType =
    session.role === "verified_vet"
      ? ("verified_vet" as const)
      : session.role === "provider"
        ? ("verified_provider" as const)
        : ("owner" as const);

  // Only verified_vet/provider/admin can mark direct validated claims
  const canDirectValidate = Boolean(
    parsed.data.promoteValidated && ["verified_vet", "provider", "admin"].includes(session.role)
  );

  if (parsed.data.mode === "revise" && parsed.data.previousNodeId) {
    const revised = await reviseEvidenceNode({
      previousNodeId: parsed.data.previousNodeId,
      petId: parsed.data.petId,
      summaryAr: parsed.data.summaryAr,
      sourceType,
      actorUserId: session.userId,
      actorRole: session.role,
      promoteValidated: canDirectValidate
    });
    return NextResponse.json({ ok: true, node: revised }, { status: 201 });
  }

  const node = await recordEvidenceNode({
    petId: parsed.data.petId,
    domain: parsed.data.domain,
    sourceType,
    summaryAr: parsed.data.summaryAr,
    context: parsed.data.context,
    createdByUserId: session.userId,
    actorRole: session.role,
    overrideTierToValidated: canDirectValidate
  });

  if (parsed.data.relatedNodeId && parsed.data.relationType) {
    await linkEvidenceRelation({
      petId: parsed.data.petId,
      fromNodeId: parsed.data.relatedNodeId,
      toNodeId: node.id,
      relationType: parsed.data.relationType
    });
  }

  return NextResponse.json({ ok: true, node }, { status: 201 });
}

const BaselinePatchSchema = z.object({
  petId: z.string().min(1),
  baselineWeightKg: z.number().min(0.5).max(110).optional(),
  baselineActivityMin: z.number().int().min(5).max(300).optional(),
  digestionBaseline: z.enum(["normal", "sensitive", "variable"]).optional(),
  socialThresholdMeters: z.number().int().min(0).max(50).optional(),
  temperamentNotes: z.string().max(200).optional(),
  researchConsent: z.boolean().optional()
});

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const body = await req.json();
  const parsed = BaselinePatchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "بيانات خط الأساس غير صالحة." }, { status: 400 });

  const access = await verifyPetWriteAccess(parsed.data.petId, session);
  if (!access.authorized) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const updated = await ensureAndUpdateBaselineProfile(
    parsed.data.petId,
    session.userId,
    session.role,
    parsed.data
  );
  return NextResponse.json({ ok: true, baseline: updated });
}
