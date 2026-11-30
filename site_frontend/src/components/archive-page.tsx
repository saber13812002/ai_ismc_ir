import { ArticleCard } from "@/components/article-card";
import type { Article } from "@/lib/site-types";

type ArchivePageProps = {
  eyebrow: string;
  title: string;
  description?: string | null;
  articles: Article[];
  siteName?: string;
};

export function ArchivePage({ eyebrow, title, description, articles, siteName }: ArchivePageProps) {
  return (
    <main className="shell-container archive-page">
      <header className="archive-header">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p>{description || `گزیده‌ای از روایت‌ها و خواندنی‌های مرتبط با ${title}.`}</p>
      </header>

      {articles.length ? (
        <section className="archive-results" aria-label={`مطالب ${title}`}>
          <div className="article-grid">
            {articles.map((article) => <ArticleCard article={article} key={article.id} variant="standard" siteName={siteName} />)}
          </div>
        </section>
      ) : (
        <section className="empty-state archive-empty" aria-labelledby="archive-empty-title">
          <span aria-hidden="true">✦</span>
          <h2 id="archive-empty-title">هنوز روایتی در این بخش منتشر نشده است</h2>
          <p>به‌زودی خواندنی‌های تازه‌ای به این آرشیو افزوده می‌شود.</p>
        </section>
      )}
    </main>
  );
}
