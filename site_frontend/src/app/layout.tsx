import type { Metadata } from "next";
import localFont from "next/font/local";
import { GirihBackdrop } from "@/components/ui/GirihBackdrop";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";
import "./ismc-refresh.css";

const pinar = localFont({
  src: [
    { path: "../fonts/pinar-300.woff2", weight: "300", style: "normal" },
    { path: "../fonts/pinar-400.woff2", weight: "400", style: "normal" },
    { path: "../fonts/pinar-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-pinar",
  display: "swap",
});

const iranYekan = localFont({
  src: [
    { path: "../fonts/iran-yekan-300.woff2", weight: "300", style: "normal" },
    { path: "../fonts/iran-yekan-400.woff2", weight: "400", style: "normal" },
    { path: "../fonts/iran-yekan-500.woff2", weight: "500", style: "normal" },
    { path: "../fonts/iran-yekan-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-iran-yekan",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "مرکز مدیریت",
    template: "%s | مرکز مدیریت",
  },
  description: "رسانهٔ تحریریه‌ای معاصر برای زنان امروز",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
      <html lang="fa" dir="rtl" suppressHydrationWarning className={`${pinar.variable} ${iranYekan.variable}`}>
      <body className="font-sans">
        <ThemeProvider>
          <GirihBackdrop />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
