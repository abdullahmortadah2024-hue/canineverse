import type { Metadata } from "next";
import { HomeWorkspace } from "@/components/HomeWorkspace";
import { getPublicSiteUrl } from "@/modules/seo/siteUrl";

export const metadata: Metadata = {
  title: "العيادة السريرية والطوارئ | Clinical Tools & Triage — Canineverse",
  description: "حاسبة سمّية الشوكولاتة، فرز الطوارئ الإرشادي، مفكرة تطعيمات AAHA، وإرشادات السفر وعلاج الدودة الشريطية GOV.UK.",
  alternates: { canonical: `${getPublicSiteUrl()}/clinic` }
};

export default function ClinicPage() {
  return <HomeWorkspace initialTab="clinic" />;
}
