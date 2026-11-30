import type { Metadata } from "next";
import { HomeWorkspace } from "@/components/HomeWorkspace";
import { getPublicSiteUrl } from "@/modules/seo/siteUrl";

export const metadata: Metadata = {
  title: "التوأم الرقمي ومختبر الذكاء | Digital Twin & AI Lab — Canineverse",
  description: "تتبع الأوزان والتطعيمات والملف الصحي الكامل، تجارب التغذية N-of-1، والمستشار السلوكي المبني على الأدلة.",
  alternates: { canonical: `${getPublicSiteUrl()}/passport` }
};

export default function PassportPage() {
  return <HomeWorkspace initialTab="passport" />;
}
