import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleViewTracker } from "@/components/article-view-tracker";
import { BookmarkButton } from "@/components/bookmark-button";
import { EditorialReactions } from "@/components/editorial-reactions";
import { NewsletterBox } from "@/components/newsletter-box";
import { ReadingProgress } from "@/components/reading-progress";
import { QuoteShareTooltip } from "@/components/QuoteShareTooltip";
import { TextSizeControl } from "@/components/TextSizeControl";
import { SiteShell } from "@/components/site-shell";
import { encodePathSegment, getApi } from "@/lib/api";
import type { Article, HomePayload } from "@/lib/site-types";
import { estimateReadingTime } from "@/lib/reading-time";

export const dynamic = "force-dynamic";

function formatDate(value?: string | null) {
  if (!value) return "به‌تازگی";
  return new Intl.DateTimeFormat("fa-IR", { dateStyle: "long" }).format(new Date(value));
}

async function getArticlePageData(slug: string) {
  try {
    return await Promise.all([
      getApi<Article>(`/articles/${encodePathSegment(slug)}`, { revalidate: 60 }),
      getApi<HomePayload>("/home", { revalidate: 60 }),
    ]);
  } catch {
    notFound();
  }
}

export default async function ArticleDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [{ data: article }, { data: shell }] = await getArticlePageData(slug);

  return (
    <SiteShell categories={shell.categories} menus={shell.menus} settings={shell.settings}>
      <article className="shell-container article-page">
        <ReadingProgress />
        <header className="article-page__header">
          <div className="article-page__eyebrow">
            {article.category ? <Link className="chip article-card__category" href={`/categories/${article.category.slug}`}>{article.category.name}</Link> : <span>تحریریهٔ شهربانو</span>}
            <span aria-hidden="true">/</span>
            <span>خواندنی‌ها</span>
          </div>
          <h1>{article.title}</h1>
          {article.excerpt && <p className="article-page__lead">{article.excerpt}</p>}
          <div className="article-page__meta">
            <time dateTime={article.published_at ?? undefined}>{formatDate(article.published_at)}</time>
            <span aria-hidden="true">•</span>
            <span>{estimateReadingTime(article.body, article.reading_time)}</span>
            {article.author?.name && <><span aria-hidden="true">•</span><span>نوشتهٔ {article.author.name}</span></>}
          </div>
          <div className="article-page__actions">
            <TextSizeControl />
            <BookmarkButton article={article} className="article-page__bookmark" />
          </div>
        </header>

        {article.cover_image && <div className="article-page__hero"><Image alt={article.title} fill priority sizes="(max-width: 900px) 100vw, 72rem" src={article.cover_image} unoptimized /></div>}

        <div
          className="article-prose prose prose-lg md:prose-xl max-w-3xl mx-auto"
          data-article-body
          dangerouslySetInnerHTML={{ __html: article.body || "<p>متن این مقاله به‌زودی تکمیل می‌شود.</p>" }}
        />
        <EditorialReactions initialReactions={article.reactions} slug={article.slug} />
        <NewsletterBox />
        <QuoteShareTooltip />
        <ArticleViewTracker slug={article.slug} />
      </article>
    </SiteShell>
  );
}
