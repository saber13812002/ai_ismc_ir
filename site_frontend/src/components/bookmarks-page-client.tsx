"use client";

import Link from "next/link";
import { ArticleCard } from "@/components/article-card";
import { useBookmarks } from "@/hooks/useBookmarks";

export function BookmarksPageClient() {
  const { bookmarks } = useBookmarks();
  return (
    <section className="shell-container bookmarks-page pb-20 md:pb-8">
      <header className="archive-header">
        <p className="eyebrow">کتابخانهٔ شخصی</p>
        <h1>نشان‌شده‌ها</h1>
        <p>روایت‌هایی که برای بازگشت، خواندن دوباره یا تأمل بیشتر نگه داشته‌اید.</p>
      </header>
      {bookmarks.length ? (
        <div className="article-grid archive-results">
          {bookmarks.map((article) => (
            <ArticleCard article={article} key={article.slug} />
          ))}
        </div>
      ) : (
        <div className="empty-state bookmarks-empty">
          <span aria-hidden="true">⌑</span>
          <h2>هنوز چیزی نشان نکرده‌اید</h2>
          <p>برای نگه‌داشتن یک روایت، نشانهٔ ذخیره را روی کارت یا صفحهٔ مقاله بزنید.</p>
          <Link className="button bookmarks-empty__link" href="/articles">
            مشاهدهٔ مقاله‌ها
          </Link>
        </div>
      )}
    </section>
  );
}
