import { eq } from "drizzle-orm";
import { db } from "@/db";
import { pets } from "@/db/schema";
import { SessionPayload, verifyVetShareToken } from "./session";

export interface PetAccessResult {
  authorized: boolean;
  accessVia: "owner" | "admin" | "vet_grant" | "denied";
  pet?: typeof pets.$inferSelect;
}

/**
 * Verifies whether the current actor owns the dog, is an admin, or is a verified_vet
 * holding an explicit owner-signed vet_validate token for that specific dog.
 */
export async function verifyPetWriteAccess(
  petId: string,
  session: SessionPayload | null,
  vetGrantToken?: string | null
): Promise<PetAccessResult> {
  if (!session) return { authorized: false, accessVia: "denied" };

  const [pet] = await db.select().from(pets).where(eq(pets.id, petId)).limit(1);
  if (!pet) return { authorized: false, accessVia: "denied" };

  if (pet.ownerId === session.userId) {
    return { authorized: true, accessVia: "owner", pet };
  }
  if (session.role === "admin") {
    return { authorized: true, accessVia: "admin", pet };
  }
  if (session.role === "verified_vet" && vetGrantToken) {
    const grant = await verifyVetShareToken(vetGrantToken);
    if (grant && grant.petId === pet.id && grant.scope === "vet_validate") {
      return { authorized: true, accessVia: "vet_grant", pet };
    }
  }

  return { authorized: false, accessVia: "denied", pet };
}
