import Link from "next/link";
import { ArticleCard } from "@/components/article-card";
import { SiteShell } from "@/components/site-shell";
import { getApi } from "@/lib/api";
import type { HomePayload } from "@/lib/site-types";

export const revalidate = 60;
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { data } = await getApi<HomePayload>("/home", { revalidate });
  const stories = data.featured.length ? data.featured : data.contents;
  const [leadStory, ...secondaryStories] = stories;

  return (
    <SiteShell categories={data.categories} menus={data.menus} settings={data.settings}>
      <div className="shell-container home-page">
        <section className="home-intro" aria-labelledby="home-intro-title">
          <p className="eyebrow">رسانهٔ زنان امروز</p>
          <h1 id="home-intro-title">روایت‌هایی برای زندگی با انتخاب‌های آگاهانه‌تر</h1>
          <p>ایده‌ها، تجربه‌ها و داستان‌هایی که گفت‌وگوهای تازه می‌سازند.</p>
        </section>
        {leadStory ? <section className="hero-grid" aria-label="داستان‌های منتخب"><ArticleCard article={leadStory} priority variant="hero" /><div className="hero-grid__secondary">{secondaryStories.slice(0, 2).map((article) => <ArticleCard article={article} key={article.id} variant="compact" />)}<blockquote className="hero-quote">«یک روایت دقیق، گاهی آغازِ دیدنِ جهان از زاویه‌ای تازه است.»<cite>تحریریهٔ شهربانو</cite></blockquote></div></section> : <section className="empty-state" aria-labelledby="empty-title"><span aria-hidden="true">✦</span><h2 id="empty-title">داستانی برای نمایش نداریم</h2><p>اولین محتوای تحریریه به‌زودی اینجا منتشر می‌شود.</p></section>}
        <section className="category-section" aria-labelledby="categories-title"><div className="section-heading"><div><p className="eyebrow">مسیرهای خواندن</p><h2 id="categories-title">موضوعات را دنبال کنید</h2></div><Link className="button secondary" href="/categories">همهٔ موضوعات</Link></div><div className="category-grid">{data.categories.slice(0, 6).map((category) => <Link className="card category-card" href={`/category/${category.slug}`} key={category.id}><span>۰{category.id}</span><h3>{category.name}</h3><p>{category.description || "مجموعه‌ای از خواندنی‌های منتخب"}</p></Link>)}</div></section>
        {data.contents.length > 0 && <section className="latest-section" aria-labelledby="latest-title"><div className="section-heading"><div><p className="eyebrow">تازه‌ترین‌ها</p><h2 id="latest-title">برای خواندن امروز</h2></div></div><div className="article-grid">{data.contents.map((article) => <ArticleCard article={article} key={article.id} variant="standard" />)}</div></section>}
      </div>
    </SiteShell>
  );
}
