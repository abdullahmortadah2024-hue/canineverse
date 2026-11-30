import type { MetadataRoute } from "next";
import { getPublicSiteUrl } from "@/modules/seo/siteUrl";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const base = getPublicSiteUrl();
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/privacy", "/terms", "/refund-policy", "/contact"],
      disallow: ["/admin", "/api/", "/card/"]
    },
    sitemap: `${base}/sitemap.xml`
  };
}
