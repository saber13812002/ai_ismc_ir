import type { Metadata } from "next";
import { Vazirmatn } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { ThemeProvider } from "@/lib/theme-context";
import Toast from "@/components/Toast";
import { DialogProvider } from "@/components/DialogProvider";

const vazirmatn = Vazirmatn({
  subsets: ["arabic", "latin"],
  variable: "--font-vazirmatn",
  display: "swap",
});

export const metadata: Metadata = {
  title: "سامانه مدیریت محتوا",
  description: "سیستم مدیریت محتوای فارسی با لاراول و نکست‌جی‌اس",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl" className={`${vazirmatn.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans bg-gray-50 text-gray-900">
        <ThemeProvider>
          <AuthProvider>
            <DialogProvider>{children}</DialogProvider>
          </AuthProvider>
        </ThemeProvider>
        <Toast />
      </body>
    </html>
  );
}
