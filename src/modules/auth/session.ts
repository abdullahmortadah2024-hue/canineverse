import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export type UserRole = "user" | "provider" | "verified_vet" | "admin";

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
}

const SESSION_COOKIE = "canineverse_session";

function getSecretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET || "canineverse-dev-secret-replace-in-production-32chars";
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      typeof payload.userId === "string" &&
      typeof payload.email === "string" &&
      typeof payload.name === "string" &&
      typeof payload.role === "string"
    ) {
      return {
        userId: payload.userId,
        email: payload.email,
        name: payload.name,
        role: payload.role as UserRole
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function setSessionCookie(payload: SessionPayload): Promise<void> {
  const token = await createSessionToken(payload);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.FORCE_SECURE_COOKIES === "true",
    path: "/",
    maxAge: 60 * 60 * 24 * 7
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

/** Generate a short-lived signed Vet token for a specific pet ID */
export async function createVetShareToken(
  petId: string,
  scope: "vet_read_only" | "vet_validate" = "vet_read_only"
): Promise<string> {
  return new SignJWT({ petId, scope })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("48h")
    .sign(getSecretKey());
}

export async function verifyVetShareToken(
  token: string
): Promise<{ petId: string; scope: "vet_read_only" | "vet_validate" } | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      (payload.scope === "vet_read_only" || payload.scope === "vet_validate") &&
      typeof payload.petId === "string"
    ) {
      return { petId: payload.petId, scope: payload.scope };
    }
    return null;
  } catch {
    return null;
  }
}
