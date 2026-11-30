import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  users,
  breeds,
  pets,
  weightLogs,
  medicalRecords,
  trainingProgress,
  providers,
  trustVerifications,
  bookings,
  adoptableDogs,
  adoptionApplications,
  products,
  orders,
  invoices,
  notifications,
  communityPosts,
  moderationReports,
  aiEvalLogs,
  championshipEntries,
  auditLogs,
  dogBaselineProfiles,
  evidenceNodes,
  evidenceRelations,
  careExperiments,
  experimentObservations,
  outcomeAssessments
} from "@/db/schema";
import { ensureDatabaseSeeded } from "@/db/seed";
import { getSession } from "@/modules/auth/session";
import { assertRole } from "@/modules/auth/rbac";

export async function GET() {
  try {
    await ensureDatabaseSeeded();
    const session = await getSession();
    assertRole(session, ["admin"]);

    const [
      userRows,
      breedRows,
      petRows,
      weightRows,
      medRows,
      trainingRows,
      providerRows,
      trustRows,
      bookingRows,
      adoptDogRows,
      adoptAppRows,
      productRows,
      orderRows,
      invoiceRows,
      notifRows,
      postRows,
      modRows,
      evalRows,
      champRows,
      auditRows,
      baselineRows,
      evNodeRows,
      evRelRows,
      expRows,
      expObsRows,
      outcomeRows
    ] = await Promise.all([
      db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          role: users.role,
          subscriptionTier: users.subscriptionTier,
          countryCode: users.countryCode,
          preferredLang: users.preferredLang,
          createdAt: users.createdAt
        })
        .from(users),
      db.select().from(breeds),
      db.select().from(pets),
      db.select().from(weightLogs),
      db.select().from(medicalRecords),
      db.select().from(trainingProgress),
      db.select().from(providers),
      db.select().from(trustVerifications),
      db.select().from(bookings),
      db.select().from(adoptableDogs),
      db.select().from(adoptionApplications),
      db.select().from(products),
      db.select().from(orders),
      db.select().from(invoices),
      db.select().from(notifications),
      db.select().from(communityPosts),
      db.select().from(moderationReports),
      db.select().from(aiEvalLogs),
      db.select().from(championshipEntries),
      db.select().from(auditLogs),
      db.select().from(dogBaselineProfiles),
      db.select().from(evidenceNodes),
      db.select().from(evidenceRelations),
      db.select().from(careExperiments),
      db.select().from(experimentObservations),
      db.select().from(outcomeAssessments)
    ]);

    const now = new Date().toISOString();
    await db.insert(auditLogs).values({
      id: `aud-${crypto.randomUUID()}`,
      actorUserId: session!.userId,
      actorRole: session!.role,
      action: "DB_BACKUP_EXPORTED",
      targetType: "database",
      targetId: "all-26-tables",
      detailsJson: JSON.stringify({ tablesCount: 26, exportedAt: now }),
      createdAt: now
    });

    const snapshot = {
      schemaVersion: "canineverse-v2",
      exportedAt: now,
      exportedBy: session!.email,
      securityNote: "User password hashes excluded from backup JSON.",
      tables: {
        users: userRows,
        breeds: breedRows,
        pets: petRows,
        weightLogs: weightRows,
        medicalRecords: medRows,
        trainingProgress: trainingRows,
        providers: providerRows,
        trustVerifications: trustRows,
        bookings: bookingRows,
        adoptableDogs: adoptDogRows,
        adoptionApplications: adoptAppRows,
        products: productRows,
        orders: orderRows,
        invoices: invoiceRows,
        notifications: notifRows,
        communityPosts: postRows,
        moderationReports: modRows,
        aiEvalLogs: evalRows,
        championshipEntries: champRows,
        auditLogs: auditRows,
        dogBaselineProfiles: baselineRows,
        evidenceNodes: evNodeRows,
        evidenceRelations: evRelRows,
        careExperiments: expRows,
        experimentObservations: expObsRows,
        outcomeAssessments: outcomeRows
      }
    };

    return new NextResponse(JSON.stringify(snapshot, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="canineverse-backup-${now.slice(0, 10)}.json"`,
        "Cache-Control": "private, no-store"
      }
    });
  } catch (err) {
    const code = err instanceof Error && err.message === "UNAUTHORIZED" ? 401 : err instanceof Error && err.message.startsWith("FORBIDDEN") ? 403 : 400;
    return NextResponse.json({ error: err instanceof Error ? err.message : "Backup failed" }, { status: code });
  }
}
