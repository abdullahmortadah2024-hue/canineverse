import type { Metadata } from "next";
import "./globals.css";
import { getPublicSiteUrl } from "@/modules/seo/siteUrl";

const siteUrl = getPublicSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Canineverse | عالم الكلاب — المنصة العالمية لصحة وتدريب ومجتمع الكلاب",
  description:
    "منصة شاملة لصحة وتدريب وسلالات الكلاب: السجل الطبي الرقمي، حاسبات السمّية والتطعيمات الإرشادية، مستشار السلالات الموثق، التوأم الرقمي، وسوق الخدمات.",
  alternates: {
    canonical: "/"
  },
  openGraph: {
    title: "Canineverse | عالم الكلاب",
    description:
      "منصة شاملة للسجلات الصحية، حاسبات السمية والتغذية، دليل السلالات الموثق، والتوأم الرقمي للكلاب.",
    url: siteUrl,
    siteName: "Canineverse",
    type: "website",
    locale: "ar_YE",
    images: [{ url: "/icons/icon-512.png", width: 512, height: 512, alt: "Canineverse" }]
  },
  twitter: {
    card: "summary",
    title: "Canineverse | عالم الكلاب",
    description: "منصة ذكية لصحة وتدريب وسلالات الكلاب.",
    images: ["/icons/icon-512.png"]
  },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/apple-touch-icon.png"
  }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <body className="font-cairo bg-stone-50 text-slate-800 dark:bg-slate-950 dark:text-slate-100 antialiased min-h-screen">
        {children}
      </body>
    </html>
  );
}
