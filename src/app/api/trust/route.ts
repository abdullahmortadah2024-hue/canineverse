import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { trustVerifications, auditLogs } from "@/db/schema";
import { ensureDatabaseSeeded } from "@/db/seed";
import { getSession } from "@/modules/auth/session";
import { assertRole } from "@/modules/auth/rbac";
import { isTrustBadgeCurrentlyValid, TrustBadgeRecord } from "@/modules/trust/badges";

export async function GET() {
  await ensureDatabaseSeeded();
  const rows = await db.select().from(trustVerifications);
  const enriched = rows.map((r) => ({
    ...r,
    currentlyValid: isTrustBadgeCurrentlyValid(r as TrustBadgeRecord)
  }));
  return NextResponse.json({ badges: enriched });
}

const IssueBadgeSchema = z.object({
  entityId: z.string().min(2),
  entityName: z.string().min(2).max(100),
  badgeType: z.enum(["verified_vet", "verified_provider", "verified_shelter", "verified_seller"]),
  certificateRef: z.string().min(3).max(60),
  issuerAuthority: z.string().min(2).max(100),
  expiresAt: z.string().refine((d) => !Number.isNaN(Date.parse(d)), "تاريخ انتهاء غير صالح")
});

export async function POST(req: Request) {
  try {
    const session = await getSession();
    assertRole(session, ["admin"]);

    const body = await req.json();
    const parsed = IssueBadgeSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "بيانات الشهادة غير صالحة" }, { status: 400 });

    const id = `tb-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();

    await db.insert(trustVerifications).values({
      id,
      entityId: parsed.data.entityId,
      entityName: parsed.data.entityName,
      badgeType: parsed.data.badgeType,
      certificateRef: parsed.data.certificateRef,
      issuerAuthority: parsed.data.issuerAuthority,
      issuedAt: now.split("T")[0],
      expiresAt: parsed.data.expiresAt,
      status: "active"
    });

    await db.insert(auditLogs).values({
      id: `aud-${crypto.randomUUID()}`,
      actorUserId: session.userId,
      actorRole: session.role,
      action: "TRUST_BADGE_ISSUED",
      targetType: parsed.data.badgeType,
      targetId: parsed.data.entityId,
      detailsJson: JSON.stringify({ certificateRef: parsed.data.certificateRef, expiresAt: parsed.data.expiresAt }),
      createdAt: now
    });

    return NextResponse.json({ id }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : msg === "FORBIDDEN" ? 403 : 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getSession();
    assertRole(session, ["admin"]);
    const { badgeId, status } = (await req.json()) as { badgeId: string; status: "active" | "revoked" };
    await db.update(trustVerifications).set({ status }).where(eq(trustVerifications.id, badgeId));
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 403 });
  }
}
