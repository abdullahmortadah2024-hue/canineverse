import type { Metadata } from "next";
import { HomeWorkspace } from "@/components/HomeWorkspace";
import { getPublicSiteUrl } from "@/modules/seo/siteUrl";

export const metadata: Metadata = {
  title: "التدريب والسلوك الإيجابي | Dog Training & Behavior — Canineverse",
  description: "منهج الطاعة بالتعزيز الإيجابي خطوة بخطوة، سجل التدريب التفاعلي، وتحديات العناية اليومية.",
  alternates: { canonical: `${getPublicSiteUrl()}/training` }
};

export default function TrainingPage() {
  return <HomeWorkspace initialTab="training" />;
}
