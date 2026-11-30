import type { Metadata } from "next";
import { HomeWorkspace } from "@/components/HomeWorkspace";
import { getPublicSiteUrl } from "@/modules/seo/siteUrl";

export const metadata: Metadata = {
  title: "الماسح الذكي وبطاقة الهوية | AI Scanner & Lost-Dog QR — Canineverse",
  description: "فحص صور الكلاب، توليد بطاقة الهوية الرقمية ورمز QR الآمن، وميزة إخفاء التواصل عند تفعيل وضع الكلب المفقود.",
  alternates: { canonical: `${getPublicSiteUrl()}/viral` }
};

export default function ViralPage() {
  return <HomeWorkspace initialTab="viral" />;
}
