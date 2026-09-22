import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteShell } from "@/components/site-shell";
import { encodePathSegment, getApi } from "@/lib/api";
import type { Article, HomePayload } from "@/lib/site-types";

export const revalidate = 300;

async function getStaticPageData(slug: string) {
  try {
    return await Promise.all([
      getApi<Article>(`/pages/${encodePathSegment(slug)}`, { revalidate }),
      getApi<HomePayload>("/home", { revalidate }),
    ]);
  } catch {
    notFound();
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;

  try {
    const { data: page } = await getApi<Article>(`/pages/${encodePathSegment(slug)}`, { revalidate });
    return {
      title: page.meta_title || `${page.title} | مرکز مدیریت`,
      description: page.meta_description || page.excerpt || undefined,
      alternates: page.canonical_url ? { canonical: page.canonical_url } : undefined,
    };
  } catch {
    return { title: "صفحه | مرکز مدیریت" };
  }
}

export default async function StaticPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [{ data: page }, { data: shell }] = await getStaticPageData(slug);

  return (
    <SiteShell categories={shell.categories} menus={shell.menus} settings={shell.settings}>
      <main className="shell-container static-page">
        <header className="static-page__header">
          <p className="eyebrow">مرکز مدیریت</p>
          <h1>{page.title}</h1>
          {page.excerpt && <p>{page.excerpt}</p>}
        </header>
        <div
          className="article-prose prose prose-lg md:prose-xl max-w-3xl mx-auto py-8"
          dangerouslySetInnerHTML={{ __html: page.body || "<p>متن این صفحه به‌زودی تکمیل می‌شود.</p>" }}
        />
      </main>
    </SiteShell>
  );
}
