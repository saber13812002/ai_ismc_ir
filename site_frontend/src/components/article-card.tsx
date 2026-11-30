import Image from "next/image";
import Link from "next/link";
import type { Article } from "@/lib/site-types";
import { estimateReadingTime } from "@/lib/reading-time";
import { BookmarkButton } from "@/components/bookmark-button";

type ArticleCardProps = {
  article: Article;
  variant?: "hero" | "standard" | "compact";
  priority?: boolean;
  siteName?: string;
};

function formatDate(value?: string | null) {
  if (!value) return "به‌تازگی";
  return new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(new Date(value));
}

export function ArticleCard({ article, variant = "standard", priority = false, siteName }: ArticleCardProps) {
  const href = `/articles/${encodeURIComponent(article.slug)}`;

  return (
    <article className={`article-card article-card--${variant}`}>
      <Link className="article-card__link" href={href} aria-label={`خواندن ${article.title}`}>
        <div className="article-card__media">
          {article.cover_image ? (
            <Image
              alt=""
              className="article-card__image"
              fill
              priority={priority}
              sizes={variant === "hero" ? "(max-width: 900px) 100vw, 62vw" : "(max-width: 700px) 100vw, 33vw"}
              src={article.cover_image}
              unoptimized
            />
          ) : (
            <div className="article-card__placeholder" aria-hidden="true"><span>{siteName || "مرکز مدیریت"}</span></div>
          )}
        </div>
        <div className="article-card__body">
          {article.category && <span className="chip article-card__category">{article.category.name}</span>}
          <h3 className="article-card__title">{article.title}</h3>
          {variant !== "compact" && article.excerpt && <p className="article-card__excerpt">{article.excerpt}</p>}
          <div className="article-card__meta">
            <time dateTime={article.published_at ?? undefined}>{formatDate(article.published_at)}</time>
            <span aria-hidden="true">•</span>
            <span>{estimateReadingTime(article.body, article.reading_time)}</span>
            {article.author?.name && <><span aria-hidden="true">•</span><span>{article.author.name}</span></>}
          </div>
        </div>
      </Link>
      <BookmarkButton article={article} className="article-card__bookmark" />
    </article>
  );
}
