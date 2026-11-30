import { ArticleCard } from "@/components/article-card";
import { ArticlePagination } from "@/components/article-pagination";
import { SiteShell } from "@/components/site-shell";
import { getApi } from "@/lib/api";
import { resolveSiteName } from "@/lib/site-brand";
import type { Article, HomePayload } from "@/lib/site-types";

export const revalidate = 60;

export default async function ArticlesPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, Number.parseInt(pageParam || "1", 10) || 1);
  const [{ data: articles, meta }, { data: shell }] = await Promise.all([
    getApi<Article[]>("/articles", { revalidate, searchParams: { page } }),
    getApi<HomePayload>("/home", { revalidate }),
  ]);
  const siteName = resolveSiteName(shell.settings);

  return (
    <SiteShell categories={shell.categories} menus={shell.menus} settings={shell.settings}>
      <main className="shell-container archive-page articles-page">
        <header className="archive-header"><p className="eyebrow">بایگانی {siteName}</p><h1>همهٔ مقاله‌ها</h1><p>روایت‌ها، راهنماها و خواندنی‌های تازهٔ تحریریه.</p></header>
        {articles.length ? <><div className="article-grid">{articles.map((article) => <ArticleCard article={article} key={article.id} variant="standard" siteName={siteName} />)}</div><ArticlePagination meta={meta} /></> : <section className="empty-state archive-empty"><span aria-hidden="true">✦</span><h2>هنوز مطلبی منتشر نشده است</h2><p>به‌زودی نخستین روایت‌ها در اینجا قرار می‌گیرند.</p></section>}
      </main>
    </SiteShell>
  );
}
