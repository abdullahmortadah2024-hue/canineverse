import type { Metadata } from "next";
import { HomeWorkspace } from "@/components/HomeWorkspace";
import { getPublicSiteUrl } from "@/modules/seo/siteUrl";

export const metadata: Metadata = {
  title: "دليل السلالات الموثق | Verified Dog Breeds — Canineverse",
  description: "استكشف 32 سلالة مع تصنيف FCI وAKC، مستشار الملاءمة المنزلية والمناخية، ومقارنة الخصائص التفاعلية.",
  alternates: { canonical: `${getPublicSiteUrl()}/breeds` }
};

export default function BreedsPage() {
  return <HomeWorkspace initialTab="breeds" />;
}
