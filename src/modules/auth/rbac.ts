import { SessionPayload, UserRole } from "./session";

const ROLE_HIERARCHY: Record<UserRole, number> = {
  user: 1,
  provider: 2,
  verified_vet: 3,
  admin: 4
};

export function hasRole(session: SessionPayload | null, allowed: UserRole[]): boolean {
  if (!session) return false;
  return allowed.includes(session.role);
}

export function hasMinRole(session: SessionPayload | null, minRole: UserRole): boolean {
  if (!session) return false;
  return ROLE_HIERARCHY[session.role] >= ROLE_HIERARCHY[minRole];
}

export function assertAuthenticated(session: SessionPayload | null): asserts session is SessionPayload {
  if (!session) {
    throw new Error("UNAUTHORIZED");
  }
}

export function assertRole(session: SessionPayload | null, allowed: UserRole[]): asserts session is SessionPayload {
  assertAuthenticated(session);
  if (!allowed.includes(session.role)) {
    throw new Error("FORBIDDEN");
  }
}
