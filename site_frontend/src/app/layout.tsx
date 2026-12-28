import type { Metadata } from "next";
import localFont from "next/font/local";
import { GirihBackdrop } from "@/components/ui/GirihBackdrop";
import { ThemeProvider } from "@/components/theme-provider";
import { AuthProvider } from "@/components/auth-provider";
import { CustomScripts } from "@/components/custom-scripts";
import { GoogleOneTap } from "@/components/GoogleOneTap";
import { getApi } from "@/lib/api";
import type { HomePayload } from "@/lib/site-types";
import { FALLBACK_SITE_NAME } from "@/lib/site-brand";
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

export async function generateMetadata(): Promise<Metadata> {
  let siteName = FALLBACK_SITE_NAME;
  let description = "رسانهٔ تحریریه‌ای معاصر";

  try {
    const { data } = await getApi<HomePayload>("/home", { revalidate: 60 });
    siteName = data.settings?.site_name?.trim() || siteName;
    description = data.settings?.description?.trim() || description;
  } catch {
    // Fallback values are used when the API is unreachable.
  }

  return {
    title: {
      default: siteName,
      template: `%s | ${siteName}`,
    },
    description,
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Fetch custom_js and custom_css from API
  let customJs = "";
  let customCss = "";
  
  try {
    const { data } = await getApi<HomePayload>("/home", { revalidate: 60 });
    customJs = data.settings?.custom_js ?? "";
    customCss = data.settings?.custom_css ?? "";
  } catch {
    // Fallback: use empty values if API fails
  }

  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning className={`${pinar.variable} ${iranYekan.variable}`}>
      <head>
        {/* Pre-hydration theme script: set theme before React loads to prevent flash */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var theme = localStorage.getItem('theme') || 'dark';
                  var systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
                  var resolvedTheme = theme === 'system' ? systemTheme : theme;
                  document.documentElement.setAttribute('data-theme', resolvedTheme);
                  document.documentElement.classList.toggle('dark', resolvedTheme === 'dark');
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="font-sans">
        <ThemeProvider>
          <AuthProvider>
            <GirihBackdrop />
            {children}
            {/* CustomScripts moved here to prevent re-injection on route changes */}
            {customJs && <CustomScripts customJs={customJs} />}
            <GoogleOneTap />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
