import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: "https://canineverse.app/", lastModified: new Date(), changeFrequency: "daily", priority: 1 },
    { url: "https://canineverse.app/card/qr-saqr-demo-2026", lastModified: new Date(), changeFrequency: "weekly", priority: 0.7 }
  ];
}
