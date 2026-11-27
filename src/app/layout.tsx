import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Canineverse | عالم الكلاب — المنصة العالمية لصحة وتدريب ومجتمع الكلاب",
  description:
    "منصة متكاملة بنية Modular Monolith تضم السجل الطبي الرقمي، حاسبات السمّية (Merck) والتطعيمات (AAHA 2024)، مستشار السلالات، المساعد الذكي، بطاقة الهوية القابلة للمشاركة، وسوق الخدمات."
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
