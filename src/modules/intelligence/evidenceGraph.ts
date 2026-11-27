import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { evidenceNodes, evidenceRelations, auditLogs } from "@/db/schema";

export type EpistemicTier = "observed" | "inferred" | "validated";
export type EvidenceDomain = "behavior" | "nutrition" | "health" | "training" | "social" | "environment";
export type EvidenceSourceType =
  | "owner"
  | "ai_behavior"
  | "ai_companion"
  | "verified_vet"
  | "verified_provider"
  | "measured_metric";
export type RelationType = "precedes" | "triggers" | "confounds" | "supports" | "contradicts";
export type ConsentScope = "private_care" | "vet_shared" | "anonymized_research";

/**
 * Enforces epistemic separation so AI guesses never auto-promote themselves to observed or validated facts.
 */
export function resolveInitialEpistemicTier(sourceType: EvidenceSourceType): EpistemicTier {
  if (sourceType === "ai_behavior" || sourceType === "ai_companion") {
    return "inferred";
  }
  if (sourceType === "verified_vet" || sourceType === "verified_provider") {
    return "validated";
  }
  return "observed";
}

export function evaluateValidationEligibility(params: {
  repeatedMeasurements: number;
  confoundersCount: number;
  expertSigned: boolean;
}): { eligible: boolean; reasonAr: string } {
  if (params.expertSigned && params.confoundersCount === 0) {
    return {
      eligible: true,
      reasonAr: "تم التحقق عبر مراجعة مختص موثق دون وجود عوامل متداخلة معترضة."
    };
  }
  if (params.confoundersCount > 0) {
    return {
      eligible: false,
      reasonAr: `لا يمكن ترقية النتيجة إلى موثقة (Validated) لوجود ${params.confoundersCount} عامل/عوامل متداخلة متزامنة؛ يُسجَّل كارتباط مرصود فقط منعاً للخلط مع السببية.`
    };
  }
  if (params.repeatedMeasurements >= 2) {
    return {
      eligible: true,
      reasonAr: "تم التحقق عبر تكرار القياسات المستقرة قبل وبعد التدخل دون عوامل متداخلة."
    };
  }
  return {
    eligible: false,
    reasonAr: "يتطلب الاعتماد قياسين بعديين متسقين على الأقل أو مصادقة طبيب/مختص معتمد."
  };
}

export async function recordEvidenceNode(input: {
  petId: string;
  domain: EvidenceDomain;
  sourceType: EvidenceSourceType;
  sourceRefId?: string | null;
  summaryAr: string;
  context?: Record<string, unknown>;
  confidencePct?: number;
  consentScope?: ConsentScope;
  createdByUserId?: string | null;
  actorRole?: string;
  overrideTierToValidated?: boolean;
}) {
  const id = `ev-${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  let tier = resolveInitialEpistemicTier(input.sourceType);
  if (input.overrideTierToValidated && tier !== "inferred") {
    tier = "validated";
  }

  const node = {
    id,
    petId: input.petId,
    domain: input.domain,
    epistemicTier: tier,
    sourceType: input.sourceType,
    sourceRefId: input.sourceRefId || null,
    summaryAr: input.summaryAr.trim(),
    contextJson: JSON.stringify(input.context || {}),
    confidencePct: Math.min(100, Math.max(10, Math.round(input.confidencePct ?? (tier === "inferred" ? 72 : 90)))),
    consentScope: input.consentScope || "private_care",
    revisionNumber: 1,
    supersededByNodeId: null,
    createdByUserId: input.createdByUserId || null,
    createdAt: now
  };

  await db.insert(evidenceNodes).values(node);

  await db.insert(auditLogs).values({
    id: `aud-${crypto.randomUUID()}`,
    actorUserId: input.createdByUserId || null,
    actorRole: input.actorRole || input.sourceType,
    action: "EVIDENCE_NODE_RECORDED",
    targetType: "evidence_node",
    targetId: id,
    detailsJson: JSON.stringify({ petId: input.petId, epistemicTier: tier, domain: input.domain }),
    createdAt: now
  });

  return node;
}

export async function linkEvidenceRelation(input: {
  petId: string;
  fromNodeId: string;
  toNodeId: string;
  relationType: RelationType;
  noteAr?: string;
}) {
  const id = `rel-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const rel = {
    id,
    petId: input.petId,
    fromNodeId: input.fromNodeId,
    toNodeId: input.toNodeId,
    relationType: input.relationType,
    noteAr: input.noteAr?.trim() || null,
    createdAt: now
  };
  await db.insert(evidenceRelations).values(rel);
  return rel;
}

/**
 * Append-only revision pattern: never silently mutate historical evidence without leaving revision trail.
 */
export async function reviseEvidenceNode(input: {
  previousNodeId: string;
  petId: string;
  summaryAr: string;
  sourceType: EvidenceSourceType;
  actorUserId: string;
  actorRole: string;
  promoteValidated?: boolean;
}) {
  const [prev] = await db.select().from(evidenceNodes).where(eq(evidenceNodes.id, input.previousNodeId)).limit(1);
  if (!prev || prev.petId !== input.petId) {
    throw new Error("عقدة الدليل الأصلية غير موجودة لهذا الكلب.");
  }

  const nextId = `ev-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const nextTier =
    input.promoteValidated && prev.epistemicTier !== "inferred"
      ? "validated"
      : resolveInitialEpistemicTier(input.sourceType);

  await db.transaction(async (tx) => {
    await tx.insert(evidenceNodes).values({
      id: nextId,
      petId: input.petId,
      domain: prev.domain,
      epistemicTier: nextTier,
      sourceType: input.sourceType,
      sourceRefId: prev.sourceRefId,
      summaryAr: input.summaryAr.trim(),
      contextJson: prev.contextJson,
      confidencePct: prev.confidencePct,
      consentScope: prev.consentScope,
      revisionNumber: prev.revisionNumber + 1,
      supersededByNodeId: null,
      createdByUserId: input.actorUserId,
      createdAt: now
    });

    await tx.update(evidenceNodes).set({ supersededByNodeId: nextId }).where(eq(evidenceNodes.id, prev.id));

    await tx.insert(auditLogs).values({
      id: `aud-${crypto.randomUUID()}`,
      actorUserId: input.actorUserId,
      actorRole: input.actorRole,
      action: "EVIDENCE_NODE_REVISED",
      targetType: "evidence_node",
      targetId: nextId,
      detailsJson: JSON.stringify({ supersededNodeId: prev.id, newRevision: prev.revisionNumber + 1 }),
      createdAt: now
    });
  });

  const [created] = await db.select().from(evidenceNodes).where(eq(evidenceNodes.id, nextId)).limit(1);
  return created;
}

export async function getPetEvidenceGraph(petId: string) {
  const nodes = await db
    .select()
    .from(evidenceNodes)
    .where(eq(evidenceNodes.petId, petId))
    .orderBy(desc(evidenceNodes.createdAt))
    .limit(60);

  const relations = await db
    .select()
    .from(evidenceRelations)
    .where(eq(evidenceRelations.petId, petId))
    .orderBy(desc(evidenceRelations.createdAt))
    .limit(80);

  return { nodes, relations };
}
