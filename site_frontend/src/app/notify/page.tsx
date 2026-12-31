import type { Metadata } from "next";
import { SiteShell } from "@/components/site-shell";
import { NotifyLanding } from "@/components/notify-landing";
import { getApi } from "@/lib/api";
import type { HomePayload } from "@/lib/site-types";
import "@/app/notify.css";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "اطلاع‌رسانی انتشار",
    description: "برای اطلاع از انتشار خدمت/ربات مورد نظر، وارد شوید و شماره موبایل خود را ثبت کنید.",
  };
}

export default async function NotifyPage() {
  const shell = await getApi<HomePayload>("/home", { revalidate })
    .then((res) => res.data)
    .catch(() => ({ categories: [], menus: [], settings: null }));

  return (
    <SiteShell categories={shell.categories} menus={shell.menus} settings={shell.settings}>
      <main className="shell-container notify-page">
        <NotifyLanding />
      </main>
    </SiteShell>
  );
}