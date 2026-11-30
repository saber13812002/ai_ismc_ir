import type { Metadata } from "next";
import { BookmarksPageClient } from "@/components/bookmarks-page-client";
import { SiteShell } from "@/components/site-shell";
import { getApi } from "@/lib/api";
import { resolveSiteName } from "@/lib/site-brand";
import type { HomePayload } from "@/lib/site-types";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  let siteName = "مرکز مدیریت";
  try {
    const { data } = await getApi<HomePayload>("/home", { revalidate });
    siteName = resolveSiteName(data.settings);
  } catch {
    // Fallback when API is unreachable.
  }
  return { title: `نشان‌شده‌ها | ${siteName}`, description: "فهرست روایت‌های ذخیره‌شده در دستگاه شما." };
}

export default async function BookmarksPage() {
  const shell = await getApi<HomePayload>("/home", { revalidate })
    .then((res) => res.data)
    .catch(() => ({ categories: [], menus: [], settings: null }));

  return (
    <SiteShell categories={shell.categories} menus={shell.menus} settings={shell.settings}>
      <BookmarksPageClient />
    </SiteShell>
  );
}
