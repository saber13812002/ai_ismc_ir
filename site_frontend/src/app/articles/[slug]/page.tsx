import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { ArticleImageLightbox } from "@/components/ArticleImageLightbox";
import { ArticleComments } from "@/components/article-comments";
import { ArticleViewTracker } from "@/components/article-view-tracker";
import { BookmarkButton } from "@/components/bookmark-button";
import { EditorialReactions } from "@/components/editorial-reactions";
import { NewsletterBox } from "@/components/newsletter-box";
import { ReadingProgress } from "@/components/reading-progress";
import { QuoteShareTooltip } from "@/components/QuoteShareTooltip";
import { ShareButtons } from "@/components/ShareButtons";
import { TextSizeControl } from "@/components/TextSizeControl";
import { SiteShell } from "@/components/site-shell";
import { encodePathSegment, getApi } from "@/lib/api";
import { resolveSiteName } from "@/lib/site-brand";
import type { Article, HomePayload, RelatedArticle } from "@/lib/site-types";
import { estimateReadingTime } from "@/lib/reading-time";

export const dynamic = "force-dynamic";

function formatDate(value?: string | null) {
  if (!value) return "به‌تازگی";
  return new Intl.DateTimeFormat("fa-IR", { dateStyle: "long" }).format(new Date(value));
}

async function getArticlePageData(slug: string, isPreview = false, authToken?: string) {
  try {
    // In preview mode, use the preview endpoint which shows content regardless of status
    const articleEndpoint = isPreview
      ? `/preview/contents/${encodePathSegment(slug)}`
      : `/articles/${encodePathSegment(slug)}`;
    
    const headers: Record<string, string> = {};
    if (isPreview && authToken) {
      headers["Authorization"] = `Bearer ${authToken}`;
    }
    
    return await Promise.all([
      getApi<Article>(articleEndpoint, { revalidate: 60, headers }),
      getApi<HomePayload>("/home", { revalidate: 60 }),
    ]);
  } catch {
    notFound();
  }
}

export default async function ArticleDetailPage({
  params,
  searchParams
}: {
  params: Promise<{ slug: string }>,
  searchParams: Promise<{ preview?: string }>
}) {
  const { slug } = await params;
  const { preview } = await searchParams;
  const isPreview = preview === "true";
  
  // Check if user is authenticated (for preview mode)
  let isAuthenticated = false;
  let authToken: string | undefined;
  
  if (isPreview) {
    const cookieStore = await cookies();
    // Check for admin auth token in cookies
    const tokenCookie = cookieStore.get("auth_token") || cookieStore.get("token");
    if (tokenCookie) {
      isAuthenticated = true;
      authToken = tokenCookie.value;
    }
  }
  
  // If preview mode but not authenticated, show 404
  if (isPreview && !isAuthenticated) {
    notFound();
  }
  
  const [{ data: article }, { data: shell }] = await getArticlePageData(slug, isPreview, authToken);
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

        {article.has_audio && article.audio_file_path && (
          <div className="article-audio-player">
            <audio controls src={article.audio_file_path}>
              مرورگر شما از پخش صوت پشتیبانی نمی‌کند.
            </audio>
          </div>
        )}

        {article.cover_image && <div className="article-page__hero"><Image alt={article.title} fill priority sizes="(max-width: 900px) 100vw, 72rem" src={article.cover_image} unoptimized /></div>}

        <ArticleImageLightbox>
          <div
            className="article-prose prose prose-lg md:prose-xl max-w-3xl mx-auto"
            data-article-body
            dangerouslySetInnerHTML={{ __html: article.body || "<p>متن این مقاله به‌زودی تکمیل می‌شود.</p>" }}
          />
        </ArticleImageLightbox>
        <ShareButtons id={article.id} slug={article.slug} />
        <EditorialReactions initialReactions={article.reactions} slug={article.slug} />
        
        {/* Related Articles Section */}
        {article.related_articles && article.related_articles.length > 0 && (
          <section className="related-articles mt-12 pt-8 border-t border-gray-200 dark:border-gray-700">
            <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-6">
              مطالب مرتبط
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {article.related_articles.map((related: RelatedArticle) => (
                <article
                  key={related.id}
                  className="bg-white dark:bg-gray-800 rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow border border-gray-200 dark:border-gray-700"
                >
                  <Link href={`/articles/${related.slug}`} className="block">
                    {related.cover_image && (
                      <div className="aspect-video relative">
                        <Image
                          src={related.cover_image}
                          alt={related.title}
                          fill
                          className="object-cover"
                          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        />
                      </div>
                    )}
                    <div className="p-4">
                      {related.category && (
                        <span className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                          {related.category.name}
                        </span>
                      )}
                      <h3 className="mt-1 text-lg font-semibold text-gray-800 dark:text-gray-100 line-clamp-2">
                        {related.title}
                      </h3>
                      {related.excerpt && (
                        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                          {related.excerpt}
                        </p>
                      )}
                      <div className="mt-3 flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                        {related.published_at && (
                          <time dateTime={related.published_at}>
                            {new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(new Date(related.published_at))}
                          </time>
                        )}
                        {related.reading_time && (
                          <>
                            <span>•</span>
                            <span>{related.reading_time}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </Link>
                </article>
              ))}
            </div>
          </section>
        )}
        
        <NewsletterBox siteName={siteName} />
        <ArticleComments slug={article.slug} siteName={siteName} />
        <QuoteShareTooltip />
        <ArticleViewTracker slug={article.slug} />
      </article>
    </SiteShell>
  );
}
