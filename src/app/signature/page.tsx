import type { Metadata } from "next";
import { HomeWorkspace } from "@/components/HomeWorkspace";
import { getPublicSiteUrl } from "@/modules/seo/siteUrl";

export const metadata: Metadata = {
  title: "العالم والمسابقات والبطولات | Canineverse World & Championships",
  description: "خريطة Canineverse World وبطولات التصوير والطاعة والرشاقة الفصلية بمشاركة صور موثقة.",
  alternates: { canonical: `${getPublicSiteUrl()}/signature` }
};

export default function SignaturePage() {
  return <HomeWorkspace initialTab="signature" />;
}
