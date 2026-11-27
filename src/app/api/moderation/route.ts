import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { moderationReports, communityPosts, auditLogs } from "@/db/schema";
import { ensureDatabaseSeeded } from "@/db/seed";
import { getSession } from "@/modules/auth/session";
import { assertRole } from "@/modules/auth/rbac";
import { checkRateLimit } from "@/modules/security/rateLimit";

const CreateReportSchema = z.object({
  targetType: z.enum(["post", "provider", "adoption", "review"]),
  targetId: z.string().min(1).max(80),
  reason: z.enum(["fake_account", "adoption_fraud", "illegal_sale", "fake_review", "animal_harm"]),
  details: z.string().min(5).max(500)
});

export async function GET() {
  try {
    await ensureDatabaseSeeded();
    const session = await getSession();
    assertRole(session, ["admin"]);

    const reports = await db
      .select()
      .from(moderationReports)
      .orderBy(desc(moderationReports.createdAt))
      .limit(50);

    return NextResponse.json({ reports });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    const status = msg === "UNAUTHORIZED" ? 401 : msg === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}

export async function POST(req: Request) {
  await ensureDatabaseSeeded();
  const ipKey = req.headers.get("x-forwarded-for") || "local-mod";
  const rate = checkRateLimit(`moderation:${ipKey}`, 10, 60_000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "تم إرسال بلاغات كثيرة مؤخراً. حاول بعد دقيقة." }, { status: 429 });
  }

  const session = await getSession();
  const body = await req.json();
  const parsed = CreateReportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات البلاغ غير مكتملة (وصف 5 أحرف فأكثر)." }, { status: 400 });
  }

  const id = `rep-${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  await db.insert(moderationReports).values({
    id,
    reporterUserId: session?.userId || null,
    targetType: parsed.data.targetType,
    targetId: parsed.data.targetId,
    reason: parsed.data.reason,
    details: parsed.data.details.trim(),
    status: "open",
    createdAt: now
  });

  await db.insert(auditLogs).values({
    id: `aud-${crypto.randomUUID()}`,
    actorUserId: session?.userId || null,
    actorRole: session?.role || "guest",
    action: "MODERATION_REPORT_SUBMITTED",
    targetType: parsed.data.targetType,
    targetId: id,
    detailsJson: JSON.stringify({ reason: parsed.data.reason, refTarget: parsed.data.targetId }),
    createdAt: now
  });

  return NextResponse.json({ id, ok: true }, { status: 201 });
}

const ResolveReportSchema = z.object({
  reportId: z.string().min(1),
  status: z.enum(["open", "resolved_removed", "dismissed"])
});

export async function PATCH(req: Request) {
  try {
    await ensureDatabaseSeeded();
    const session = await getSession();
    assertRole(session, ["admin"]);

    const body = await req.json();
    const parsed = ResolveReportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "بيانات تحديث البلاغ غير صالحة." }, { status: 400 });
    }

    const [rep] = await db
      .select()
      .from(moderationReports)
      .where(eq(moderationReports.id, parsed.data.reportId))
      .limit(1);
    if (!rep) {
      return NextResponse.json({ error: "البلاغ غير موجود." }, { status: 404 });
    }

    await db.transaction(async (tx) => {
      await tx
        .update(moderationReports)
        .set({ status: parsed.data.status })
        .where(eq(moderationReports.id, rep.id));

      if (parsed.data.status === "resolved_removed" && rep.targetType === "post") {
        await tx.delete(communityPosts).where(eq(communityPosts.id, rep.targetId));
      }

      await tx.insert(auditLogs).values({
        id: `aud-${crypto.randomUUID()}`,
        actorUserId: session.userId,
        actorRole: session.role,
        action: "MODERATION_REPORT_RESOLVED",
        targetType: rep.targetType,
        targetId: rep.id,
        detailsJson: JSON.stringify({ status: parsed.data.status, refTarget: rep.targetId }),
        createdAt: new Date().toISOString()
      });
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    const status = msg === "UNAUTHORIZED" ? 401 : msg === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}
