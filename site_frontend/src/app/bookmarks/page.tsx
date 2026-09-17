import type { Metadata } from "next";
import { BookmarksPageClient } from "@/components/bookmarks-page-client";
import { SiteShell } from "@/components/site-shell";

export const metadata: Metadata = { title: "نشان‌شده‌ها | شهربانو", description: "فهرست روایت‌های ذخیره‌شده در دستگاه شما." };

export default function BookmarksPage() {
  return <SiteShell categories={[]} menus={[]} settings={null}><BookmarksPageClient /></SiteShell>;
}
