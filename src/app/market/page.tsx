import type { Metadata } from "next";
import { HomeWorkspace } from "@/components/HomeWorkspace";
import { getPublicSiteUrl } from "@/modules/seo/siteUrl";

export const metadata: Metadata = {
  title: "السوق التوضيحي والمجتمع والدعم الطوعي | Market & Community — Canineverse",
  description: "بيانات معاينة تجريبية للخدمات والمتجر والتبني، مجتمع المربين، والدعم الطوعي عبر USDT على شبكة Polygon (POL).",
  alternates: { canonical: `${getPublicSiteUrl()}/market` }
};

export default function MarketPage() {
  return <HomeWorkspace initialTab="market" />;
}
