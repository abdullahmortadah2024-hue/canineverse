import { describe, it, expect } from "vitest";
import { hasRole, hasMinRole, assertRole } from "./rbac";
import { INITIAL_BREEDS, rankBreedsForUser } from "../breeds/data";

describe("RBAC & Breed Finder Intelligence", () => {
  const userSession = { userId: "u1", email: "u@test.com", name: "User", role: "user" as const };
  const adminSession = { userId: "a1", email: "a@test.com", name: "Admin", role: "admin" as const };

  it("enforces role hierarchy and blocks unauthorized access", () => {
    expect(hasRole(userSession, ["admin"])).toBe(false);
    expect(hasMinRole(adminSession, "verified_vet")).toBe(true);
    expect(() => assertRole(userSession, ["admin", "verified_vet"])).toThrow("FORBIDDEN");
    expect(() => assertRole(null, ["user"])).toThrow("UNAUTHORIZED");
  });

  it("ranks heat-tolerant apartment-friendly breeds appropriately with explanations", () => {
    const ranked = rankBreedsForUser(INITIAL_BREEDS, {
      space: "apartment",
      climate: "hot",
      exerciseMinutes: 55,
      firstTime: true,
      kids: true,
      lowShedding: true,
      guardPriority: false
    });
    expect(ranked[0].breed.id).toBe("poodle");
    expect(ranked[0].explanationAr.length).toBeGreaterThan(5);
  });
});
