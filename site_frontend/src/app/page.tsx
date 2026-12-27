import Image from "next/image";
import Link from "next/link";
import { ArticleCard } from "@/components/article-card";
import { FeaturedCategoryCard } from "@/components/featured-category-card";
import { SiteShell } from "@/components/site-shell";
import { HeroDiscoveryHub } from "@/components/hero-discovery-hub";
import { getApi } from "@/lib/api";
import { resolveSiteName } from "@/lib/site-brand";
import type { Article, HomePayload } from "@/lib/site-types";

export const revalidate = 60;
export const dynamic = "force-dynamic";

const emptyHomePayload: HomePayload = {
  contents: [],
  featured: [],
  categories: [],
  menus: [],
  settings: null,
};

export default async function HomePage() {
  // Keep the public landing page available while the content API is being
  // configured. Other content routes still report an explicit API error.
  const [data, dailyPickResponse] = await Promise.all([
    getApi<HomePayload>("/home", { revalidate })
      .then((response) => response.data)
      .catch(() => emptyHomePayload),
    getApi<{ data: Article | null }>("/public/daily-pick", { revalidate })
      .then((response) => response.data)
      .catch(() => ({ data: null })),
  ]);
  
  const dailyPick = dailyPickResponse.data;
  const stories = data.featured.length ? data.featured : data.contents;
  const [leadStory, ...secondaryStories] = stories;
  const hero = data.home?.hero_content;
  const featuredCategories = data.home?.featured_categories ?? [];
  const pulse = data.home?.pulse ?? null;
  const siteName = resolveSiteName(data.settings);

  return (
    <SiteShell categories={data.categories} menus={data.menus} settings={data.settings}>
      <div className="shell-container home-page">
        {dailyPick && (
          <section className="daily-pick-section" aria-labelledby="daily-pick-title">
            <div className="daily-pick-badge">پیشنهاد روز</div>
            <ArticleCard article={dailyPick} priority variant="hero" siteName={siteName} />
          </section>
        )}
        
        <section className="home-hero-layout" aria-labelledby="home-intro-title">
          <div className="home-intro">
            <p className="eyebrow">رسانه متخصصین و کنشگران هوش مصنوعی ایران</p>
            <h1 id="home-intro-title">{hero?.title || <>روایت‌های شما برای همبستگی اعضای باشگاه برای پیشرفت <span className="hero-marker relative inline-block isolate before:absolute before:-bottom-1 before:right-0 before:-z-10 before:h-3 before:w-full before:rounded-sm before:bg-[color-mix(in_srgb,var(--color-accent)_22%,transparent)] before:content-['']">هوش مصنوعی</span> در ایران.</>}</h1>
            <p>{hero?.subtitle || "ایده‌ها، تجربه‌ها و داستان‌هایی که پیشرفت‌های تازه می‌سازند."}</p>
            <div className="home-intro__actions">
              <Link className="home-intro__cta home-intro__cta--primary" href={hero?.button_label && hero.button_url ? hero.button_url : "/services/"}>
                <span>{hero?.button_label || "کشف خدمات هوش مصنوعی"}</span><span aria-hidden="true">↗</span>
              </Link>
              <Link className="home-intro__cta home-intro__cta--secondary" href="/articles">مطالعه مقالات</Link>
            </div>
          </div>

          <HeroDiscoveryHub pulse={pulse} hero={hero} siteName={siteName} />
        </section>

        {leadStory ? <section className="hero-grid" aria-label="داستان‌های منتخب"><ArticleCard article={leadStory} priority variant="hero" siteName={siteName} /><div className="hero-grid__secondary">{secondaryStories.slice(0, 4).map((article) => <ArticleCard article={article} key={article.id} variant="compact" siteName={siteName} />)}<blockquote className="hero-quote">«یک روایت دقیق، گاهی آغازِ دیدنِ جهان از زاویه‌ای تازه است.»<cite>تحریریهٔ {siteName}</cite></blockquote></div></section> : <section className="empty-state" aria-labelledby="empty-title"><span aria-hidden="true">✦</span><h2 id="empty-title">داستانی برای نمایش نداریم</h2><p>اولین محتوای تحریریه به‌زودی اینجا منتشر می‌شود.</p></section>}
        {featuredCategories.length > 0 && <section className="featured-categories" aria-labelledby="featured-categories-title"><div className="section-heading"><div><p className="eyebrow">انتخاب تحریریه</p><h2 id="featured-categories-title">موضوعات ویژه</h2></div></div><div className="featured-category-grid">{featuredCategories.map((category) => <FeaturedCategoryCard category={category} key={category.id} siteName={siteName} />)}</div></section>}
        <section className="category-section" aria-labelledby="categories-title"><div className="section-heading"><div><p className="eyebrow">مسیرهای خواندن</p><h2 id="categories-title">موضوعات را دنبال کنید</h2></div></div><div className="category-grid">{data.categories.slice(0, 6).map((category) => <Link className="card category-card" href={`/categories/${category.slug}`} key={category.id}><div className="category-card__thumb">{category.image ? <Image alt="" fill sizes="(max-width:700px) 100vw, 33vw" src={category.image} unoptimized /> : <div className="category-card__placeholder" aria-hidden="true" />}</div><div className="category-card__body"><h3>{category.name}</h3><p>{category.description || "مجموعه‌ای از خواندنی‌های منتخب"}</p></div></Link>)}</div></section>
        {data.contents.length > 0 && <section className="latest-section" aria-labelledby="latest-title"><div className="section-heading"><div><p className="eyebrow">تازه‌ترین‌ها</p><h2 id="latest-title">برای خواندن امروز</h2></div></div><div className="article-grid">{data.contents.map((article) => <ArticleCard article={article} key={article.id} variant="standard" siteName={siteName} />)}</div></section>}
      </div>
    </SiteShell>
  );
}
