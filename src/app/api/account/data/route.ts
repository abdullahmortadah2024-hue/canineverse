import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  users,
  pets,
  weightLogs,
  medicalRecords,
  trainingProgress,
  bookings,
  adoptionApplications,
  orders,
  invoices,
  notifications,
  communityPosts,
  championshipEntries,
  dogBaselineProfiles,
  evidenceNodes,
  evidenceRelations,
  careExperiments,
  experimentObservations,
  outcomeAssessments,
  pushSubscriptions,
  auditLogs
} from "@/db/schema";
import { clearSessionCookie, getSession } from "@/modules/auth/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const [userRow] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      subscriptionTier: users.subscriptionTier,
      countryCode: users.countryCode,
      preferredLang: users.preferredLang,
      preferredTheme: users.preferredTheme,
      createdAt: users.createdAt
    })
    .from(users)
    .where(eq(users.id, session.userId))
    .limit(1);

  if (!userRow) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  const userPets = await db.select().from(pets).where(eq(pets.ownerId, session.userId));
  const petIds = userPets.map((p) => p.id);

  const [userBookings, userOrders, userInvoices, userNotifications, userPosts, userChamps, userAdoptions, userPush] =
    await Promise.all([
      db.select().from(bookings).where(eq(bookings.userId, session.userId)),
      db.select().from(orders).where(eq(orders.userId, session.userId)),
      db.select().from(invoices).where(eq(invoices.userId, session.userId)),
      db.select().from(notifications).where(eq(notifications.userId, session.userId)),
      db.select().from(communityPosts).where(eq(communityPosts.userId, session.userId)),
      db.select().from(championshipEntries).where(eq(championshipEntries.userId, session.userId)),
      db.select().from(adoptionApplications).where(eq(adoptionApplications.userId, session.userId)),
      db.select({ id: pushSubscriptions.id, endpoint: pushSubscriptions.endpoint, createdAt: pushSubscriptions.createdAt }).from(pushSubscriptions).where(eq(pushSubscriptions.userId, session.userId))
    ]);

  let petDetails = {
    weights: [] as Array<typeof weightLogs.$inferSelect>,
    medicalRecords: [] as Array<typeof medicalRecords.$inferSelect>,
    trainings: [] as Array<typeof trainingProgress.$inferSelect>,
    baselines: [] as Array<typeof dogBaselineProfiles.$inferSelect>,
    evidenceNodes: [] as Array<typeof evidenceNodes.$inferSelect>,
    evidenceRelations: [] as Array<typeof evidenceRelations.$inferSelect>,
    experiments: [] as Array<typeof careExperiments.$inferSelect>,
    observations: [] as Array<typeof experimentObservations.$inferSelect>,
    outcomes: [] as Array<typeof outcomeAssessments.$inferSelect>
  };

  if (petIds.length > 0) {
    const [weights, med, trn, bas, evN, evR, exps, obs, outs] = await Promise.all([
      db.select().from(weightLogs).where(inArray(weightLogs.petId, petIds)),
      db.select().from(medicalRecords).where(inArray(medicalRecords.petId, petIds)),
      db.select().from(trainingProgress).where(inArray(trainingProgress.petId, petIds)),
      db.select().from(dogBaselineProfiles).where(inArray(dogBaselineProfiles.petId, petIds)),
      db.select().from(evidenceNodes).where(inArray(evidenceNodes.petId, petIds)),
      db.select().from(evidenceRelations).where(inArray(evidenceRelations.petId, petIds)),
      db.select().from(careExperiments).where(inArray(careExperiments.petId, petIds)),
      db.select().from(experimentObservations).where(inArray(experimentObservations.petId, petIds)),
      db.select().from(outcomeAssessments).where(inArray(outcomeAssessments.petId, petIds))
    ]);
    petDetails = {
      weights,
      medicalRecords: med,
      trainings: trn,
      baselines: bas,
      evidenceNodes: evN,
      evidenceRelations: evR,
      experiments: exps,
      observations: obs,
      outcomes: outs
    };
  }

  const exportedAt = new Date().toISOString();
  const payload = {
    service: "Canineverse",
    exportedAt,
    account: userRow,
    dogs: userPets,
    ...petDetails,
    bookings: userBookings,
    orders: userOrders,
    invoices: userInvoices,
    notifications: userNotifications,
    communityPosts: userPosts,
    championshipEntries: userChamps,
    adoptionApplications: userAdoptions,
    pushSubscriptions: userPush
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="canineverse-personal-export-${exportedAt.slice(0, 10)}.json"`,
      "Cache-Control": "no-store"
    }
  });
}

const DeleteAccountSchema = z.object({
  confirmPhrase: z.literal("DELETE")
});

export async function DELETE(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const parsed = DeleteAccountSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'لتأكيد الحذف النهائي، أرسل عبارة "DELETE" بدقة.' },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const scrubbedHash = crypto.createHash("sha256").update(session.userId).digest("hex").slice(0, 16);

  await db.delete(users).where(eq(users.id, session.userId));
  await db.insert(auditLogs).values({
    id: `aud-${crypto.randomUUID()}`,
    actorUserId: null,
    actorRole: session.role,
    action: "ACCOUNT_AND_DATA_DELETED",
    targetType: "user_scrubbed",
    targetId: scrubbedHash,
    detailsJson: JSON.stringify({ deletedAt: now }),
    createdAt: now
  });

  await clearSessionCookie();
  return NextResponse.json({ ok: true, deletedAt: now });
}
