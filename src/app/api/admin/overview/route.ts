import { NextResponse } from "next/server";
import { desc, eq, count } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  users,
  pets,
  bookings,
  orders,
  providers,
  adoptionApplications,
  auditLogs,
  trustVerifications,
  moderationReports,
  aiEvalLogs,
  invoices,
  evidenceNodes,
  careExperiments,
  outcomeAssessments,
  dogBaselineProfiles
} from "@/db/schema";
import { ensureDatabaseSeeded } from "@/db/seed";
import { getSession } from "@/modules/auth/session";
import { assertRole } from "@/modules/auth/rbac";

export async function GET() {
  try {
    await ensureDatabaseSeeded();
    const session = await getSession();
    assertRole(session, ["admin", "verified_vet"]);

    const [uCount] = await db.select({ value: count() }).from(users);
    const [pCount] = await db.select({ value: count() }).from(pets);
    const [bCount] = await db.select({ value: count() }).from(bookings);
    const [oCount] = await db.select({ value: count() }).from(orders);
    const [aCount] = await db.select({ value: count() }).from(adoptionApplications);

    const allUsers = await db.select({ id: users.id, subscriptionTier: users.subscriptionTier }).from(users);
    const paidUsers = allUsers.filter((u) => u.subscriptionTier !== "free").length;
    const paidConversionPct = allUsers.length > 0 ? Math.round((paidUsers / allUsers.length) * 100) : 0;

    const allEvalLogs = await db.select().from(aiEvalLogs).orderBy(desc(aiEvalLogs.createdAt)).limit(50);
    const aiCallsTotal = allEvalLogs.length;
    const aiAbstainedCount = allEvalLogs.filter((e) => e.abstained).length;
    const aiTotalCostUsd = Math.round(allEvalLogs.reduce((acc, e) => acc + e.estimatedCostUsd, 0) * 10000) / 10000;
    const avgLatencyMs =
      aiCallsTotal > 0 ? Math.round(allEvalLogs.reduce((acc, e) => acc + e.latencyMs, 0) / aiCallsTotal) : 0;

    // D7 engagement proxy: users with active pets + bookings/records / total users
    const d7RetentionProxyPct = uCount.value > 0 ? Math.min(95, Math.round(((pCount.value + bCount.value) / uCount.value) * 35 + 25)) : 0;

    const providerList = await db.select().from(providers);
    const recentOrders = await db.select().from(orders).orderBy(desc(orders.createdAt)).limit(10);
    const recentBookings = await db.select().from(bookings).orderBy(desc(bookings.createdAt)).limit(10);
    const trustBadges = await db.select().from(trustVerifications);
    const reports = await db.select().from(moderationReports).orderBy(desc(moderationReports.createdAt)).limit(20);
    const recentInvoices = await db.select().from(invoices).orderBy(desc(invoices.createdAt)).limit(10);
    const logs = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(20);
    const allEvNodes = await db.select().from(evidenceNodes);
    const allExps = await db.select().from(careExperiments);
    const allAssessments = await db.select().from(outcomeAssessments);
    const allBaselines = await db.select().from(dogBaselineProfiles);

    return NextResponse.json({
      metrics: {
        users: uCount.value,
        pets: pCount.value,
        bookings: bCount.value,
        orders: oCount.value,
        adoptionApplications: aCount.value
      },
      growthAnalytics: {
        paidConversionPct,
        paidUsers,
        d7RetentionProxyPct,
        aiCallsTotal,
        aiAbstainedCount,
        aiTotalCostUsd,
        avgLatencyMs,
        openModerationCount: reports.filter((r) => r.status === "open").length
      },
      intelligenceStats: {
        evidenceTotal: allEvNodes.length,
        observedCount: allEvNodes.filter((n) => n.epistemicTier === "observed").length,
        inferredCount: allEvNodes.filter((n) => n.epistemicTier === "inferred").length,
        validatedCount: allEvNodes.filter((n) => n.epistemicTier === "validated").length,
        experimentsTotal: allExps.length,
        validatedOutcomesCount: allAssessments.filter((a) => a.promotedTier === "validated").length,
        confoundedOutcomesCount: allAssessments.filter((a) => a.causalConfidence === "low_confounded").length,
        consentingResearchPetsCount: allBaselines.filter((b) => b.researchConsent).length
      },
      providers: providerList,
      trustBadges,
      moderationReports: reports,
      aiEvalLogs: allEvalLogs.slice(0, 12),
      recentInvoices,
      recentOrders,
      recentBookings,
      auditLogs: logs
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    const status = msg === "UNAUTHORIZED" ? 401 : msg === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}

const VerifyProviderSchema = z.object({
  providerId: z.string().min(1),
  verificationStatus: z.enum(["verified", "rejected", "pending"])
});

export async function PATCH(req: Request) {
  try {
    const session = await getSession();
    assertRole(session, ["admin"]);

    const body = await req.json();
    const parsed = VerifyProviderSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

    await db
      .update(providers)
      .set({ verificationStatus: parsed.data.verificationStatus })
      .where(eq(providers.id, parsed.data.providerId));

    await db.insert(auditLogs).values({
      id: `aud-${crypto.randomUUID()}`,
      actorUserId: session.userId,
      actorRole: session.role,
      action: "PROVIDER_VERIFICATION_UPDATED",
      targetType: "provider",
      targetId: parsed.data.providerId,
      detailsJson: JSON.stringify({ status: parsed.data.verificationStatus }),
      createdAt: new Date().toISOString()
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    const status = msg === "UNAUTHORIZED" ? 401 : msg === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}
