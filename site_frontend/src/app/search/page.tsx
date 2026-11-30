import { ArticleCard } from "@/components/article-card";
import { SearchForm } from "@/components/search-form";
import { SiteShell } from "@/components/site-shell";
import { getApi } from "@/lib/api";
import { resolveSiteName } from "@/lib/site-brand";
import type { HomePayload, SearchPayload } from "@/lib/site-types";

export const revalidate = 60;

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const params = await searchParams;
  const rawQuery = Array.isArray(params.q) ? params.q[0] : params.q;
  const query = rawQuery?.trim() ?? "";
  const [{ data: shell }, searchResult] = await Promise.all([
    getApi<HomePayload>("/home", { revalidate }),
    query ? getApi<SearchPayload>("/search", { revalidate, searchParams: { q: query } }) : Promise.resolve(null),
  ]);
  const articles = searchResult?.data.contents ?? [];
  const siteName = resolveSiteName(shell.settings);

  return (
    <SiteShell categories={shell.categories} menus={shell.menus} settings={shell.settings}>
      <main className="shell-container search-page">
        <header className="search-page__header">
          <p className="eyebrow">جست‌وجوی {siteName}</p>
          <h1>در میان روایت‌ها جست‌وجو کنید</h1>
          <p>نام موضوع، تجربه یا پرسش خود را وارد کنید تا به خواندنی‌های مرتبط برسید.</p>
          <SearchForm initialQuery={query} key={query} siteName={siteName} />
        </header>

        {query ? (
          <section className="search-results" aria-labelledby="search-results-title">
            <div className="search-results__heading">
              <p className="eyebrow">نتایج</p>
              <h2 id="search-results-title">{articles.length ? `نتایج برای «${query}»` : "نتیجه‌ای پیدا نشد"}</h2>
            </div>
            {articles.length ? (
              <div className="article-grid">
                {articles.map((article) => <ArticleCard article={article} key={article.id} variant="standard" />)}
              </div>
            ) : (
              <div className="empty-state search-empty">
                <span aria-hidden="true">⌕</span>
                <h2>برای این عبارت روایتی یافت نشد</h2>
                <p>لطفاً کلمات دیگری را امتحان کنید یا عبارت جست‌وجو را کوتاه‌تر بنویسید.</p>
              </div>
            )}
          </section>
        ) : (
          <section className="empty-state search-empty" aria-labelledby="search-prompt-title">
            <span aria-hidden="true">⌕</span>
            <h2 id="search-prompt-title">آمادهٔ کشف یک روایت تازه‌اید؟</h2>
            <p>عبارتی را در کادر بالا وارد کنید تا جست‌وجو آغاز شود.</p>
          </section>
        )}
      </main>
    </SiteShell>
  );
}
