import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/card/"],
      disallow: ["/admin", "/api/admin"]
    },
    sitemap: "https://canineverse.app/sitemap.xml"
  };
}
