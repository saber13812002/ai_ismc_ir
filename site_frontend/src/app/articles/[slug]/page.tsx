import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleImageLightbox } from "@/components/ArticleImageLightbox";
import { ArticleComments } from "@/components/article-comments";
import { ArticleViewTracker } from "@/components/article-view-tracker";
import { BookmarkButton } from "@/components/bookmark-button";
import { EditorialReactions } from "@/components/editorial-reactions";
import { NewsletterBox } from "@/components/newsletter-box";
import { ReadingProgress } from "@/components/reading-progress";
import { QuoteShareTooltip } from "@/components/QuoteShareTooltip";
import { TextSizeControl } from "@/components/TextSizeControl";
import { SiteShell } from "@/components/site-shell";
import { encodePathSegment, getApi } from "@/lib/api";
import { resolveSiteName } from "@/lib/site-brand";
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
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL || "https://ai.ismc.ir";
  const siteName = resolveSiteName(shell.settings);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title,
    description: article.excerpt || article.title,
    image: article.cover_image ? [article.cover_image] : [],
    datePublished: article.published_at || new Date().toISOString(),
    author: {
      "@type": "Person",
      name: article.author?.name || `تحریریه ${siteName}`,
    },
    publisher: {
      "@type": "Organization",
      name: siteName,
      logo: {
        "@type": "ImageObject",
        url: `${baseUrl}/logo.png`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${baseUrl}/articles/${article.slug}`,
    },
  };

  return (
    <SiteShell categories={shell.categories} menus={shell.menus} settings={shell.settings}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <article className="shell-container article-page">
        <ReadingProgress />
        <header className="article-page__header">
          <div className="article-page__eyebrow">
            {article.category ? <Link className="chip article-card__category" href={`/categories/${article.category.slug}`}>{article.category.name}</Link> : <span>تحریریهٔ {siteName}</span>}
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

        <ArticleImageLightbox>
          <div
            className="article-prose prose prose-lg md:prose-xl max-w-3xl mx-auto"
            data-article-body
            dangerouslySetInnerHTML={{ __html: article.body || "<p>متن این مقاله به‌زودی تکمیل می‌شود.</p>" }}
          />
        </ArticleImageLightbox>
        <EditorialReactions initialReactions={article.reactions} slug={article.slug} />
        <NewsletterBox siteName={siteName} />
        <ArticleComments slug={article.slug} siteName={siteName} />
        <QuoteShareTooltip />
        <ArticleViewTracker slug={article.slug} />
      </article>
    </SiteShell>
  );
}
