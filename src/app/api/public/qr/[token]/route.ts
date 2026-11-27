import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { pets, medicalRecords } from "@/db/schema";
import { ensureDatabaseSeeded } from "@/db/seed";
import { verifyVetShareToken } from "@/modules/auth/session";

export async function GET(_req: Request, context: { params: Promise<{ token: string }> }) {
  await ensureDatabaseSeeded();
  const { token } = await context.params;

  // Support either Pawprint QR public token OR signed 48-hour vet read-only JWT
  const vetJwt = await verifyVetShareToken(token);
  const rows = vetJwt
    ? await db.select().from(pets).where(eq(pets.id, vetJwt.petId)).limit(1)
    : await db.select().from(pets).where(eq(pets.qrPublicToken, token)).limit(1);

  const pet = rows[0];
  if (!pet) return NextResponse.json({ error: "البطاقة غير موجودة أو منتهية الصلاحية." }, { status: 404 });

  // Privacy-first: Do NOT expose owner email/phone directly on public QR view unless Vet Read-Only token
  const records = vetJwt ? await db.select().from(medicalRecords).where(eq(medicalRecords.petId, pet.id)) : [];

  return NextResponse.json({
    mode: vetJwt ? "vet_read_only" : "public_qr_card",
    pet: {
      name: pet.name,
      breedLabel: pet.breedLabel,
      personalityTag: pet.personalityTag,
      avatarUrl: pet.avatarUrl,
      isLost: pet.isLost,
      lostLastSeen: pet.lostLastSeen,
      dob: vetJwt ? pet.dob : undefined,
      weightKg: vetJwt ? pet.weightKg : undefined,
      microchip: vetJwt ? pet.microchip : undefined
    },
    records
  });
}
