export type TrustBadgeType = "verified_vet" | "verified_provider" | "verified_shelter" | "verified_seller";

export interface TrustBadgeRecord {
  id: string;
  entityId: string;
  entityName: string;
  badgeType: TrustBadgeType;
  certificateRef: string;
  issuerAuthority: string;
  issuedAt: string;
  expiresAt: string;
  status: "active" | "expired" | "revoked";
}

export const BADGE_LABELS: Record<TrustBadgeType, { ar: string; en: string }> = {
  verified_vet: { ar: "طبيب بيطري موثّق", en: "Verified Veterinarian" },
  verified_provider: { ar: "مقدم رعاية موثّق", en: "Verified Service Provider" },
  verified_shelter: { ar: "ملجأ تبنٍ موثّق", en: "Verified Shelter" },
  verified_seller: { ar: "بائع تجاري موثّق", en: "Verified Seller" }
};

export const SAMPLE_PREVIEW_PROVIDER_IDS = new Set(["prov-1", "prov-2", "prov-3", "prov-4"]);
export const SAMPLE_PREVIEW_TRUST_IDS = new Set(["tv-vet-salma", "tv-prov-1", "tv-shelter-1", "tv-seller-1"]);
export const SAMPLE_PREVIEW_PRODUCT_IDS = new Set(["prod-1", "prod-2", "prod-3"]);
export const SAMPLE_PREVIEW_ADOPT_IDS = new Set(["adopt-1", "adopt-2"]);

export function isTrustBadgeCurrentlyValid(badge: TrustBadgeRecord, now = new Date()): boolean {
  if (badge.status !== "active") return false;
  const exp = new Date(badge.expiresAt);
  if (Number.isNaN(exp.getTime())) return false;
  return exp >= now;
}
