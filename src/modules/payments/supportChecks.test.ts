import { describe, expect, it } from "vitest";
import { isValidPolygonTxHash, USDT_POLYGON_DEPOSIT_ADDRESS } from "./usdtPolygon";
import { COUNTRY_PROFILES } from "@/modules/i18n/localization";
import { SAMPLE_PREVIEW_PROVIDER_IDS } from "@/modules/trust/badges";

describe("Voluntary USDT Polygon & Global Defaults", () => {
  it("pins exact Polygon USDT wallet and validates tx hashes", () => {
    expect(USDT_POLYGON_DEPOSIT_ADDRESS).toBe("0x7e0a502f96a52132a52c077c9fe4f0a8de572da0");
    expect(isValidPolygonTxHash("0x" + "a1".repeat(32))).toBe(true);
    expect(isValidPolygonTxHash("0x1234")).toBe(false);
    expect(isValidPolygonTxHash("not-a-hash")).toBe(false);
  });

  it("exposes GLOBAL USD default and Yemen YER localization", () => {
    expect(COUNTRY_PROFILES.GLOBAL.currencyCode).toBe("USD");
    expect(COUNTRY_PROFILES.YE.currencyCode).toBe("YER");
    expect(COUNTRY_PROFILES.YE.currencySymbolAr).toBe("ر.ي");
  });

  it("explicitly tracks seeded marketplace IDs as sample previews", () => {
    expect(SAMPLE_PREVIEW_PROVIDER_IDS.has("prov-1")).toBe(true);
    expect(SAMPLE_PREVIEW_PROVIDER_IDS.has("prov-4")).toBe(true);
  });
});
