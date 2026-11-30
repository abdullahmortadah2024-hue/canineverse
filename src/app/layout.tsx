import type { Metadata, Viewport } from "next";
import { Cairo, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { getPublicSiteUrl } from "@/modules/seo/siteUrl";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "600", "700", "800", "900"],
  variable: "--font-cairo",
  display: "swap"
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "700", "800"],
  variable: "--font-jakarta",
  display: "swap"
});

const siteUrl = getPublicSiteUrl();

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafaf9" },
    { media: "(prefers-color-scheme: dark)", color: "#020617" }
  ],
  width: "device-width",
  initialScale: 1
};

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
    <html lang="ar" dir="rtl" className={`${cairo.variable} ${jakarta.variable} overflow-x-hidden`} suppressHydrationWarning>
      <body className="font-cairo bg-stone-50 text-slate-800 dark:bg-slate-950 dark:text-slate-100 antialiased min-h-screen overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
