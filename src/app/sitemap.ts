import type { MetadataRoute } from "next";
import { getPublicSiteUrl } from "@/modules/seo/siteUrl";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getPublicSiteUrl();
  const now = new Date();
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${base}/breeds`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/clinic`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/training`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/viral`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/passport`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/market`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/signature`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/privacy`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/terms`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/refund-policy`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.5 }
  ];
}
