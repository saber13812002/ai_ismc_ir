"use client";

import { useBookmarks } from "@/hooks/useBookmarks";
import type { Article } from "@/lib/site-types";

export function BookmarkButton({ article, className = "" }: { article: Article; className?: string }) {
  const { isBookmarked, toggle } = useBookmarks();
  const active = isBookmarked(article.slug);
  return <button aria-label={active ? `حذف ${article.title} از نشان‌شده‌ها` : `نشان‌کردن ${article.title}`} aria-pressed={active} className={`bookmark-button ${active ? "is-active" : ""} ${className}`} onClick={() => toggle(article)} type="button"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6.5 4.5h11v15l-5.5-3.7-5.5 3.7z" /></svg><span className="sr-only">{active ? "ذخیره‌شده" : "ذخیرهٔ مقاله"}</span></button>;
}
