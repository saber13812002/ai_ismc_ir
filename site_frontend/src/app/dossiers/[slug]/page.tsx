import Image from "next/image";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleCard } from "@/components/article-card";
import { SiteShell } from "@/components/site-shell";
import { encodePathSegment, getApi } from "@/lib/api";
import { FALLBACK_SITE_NAME } from "@/lib/site-brand";
import type { DossierPayload, HomePayload } from "@/lib/site-types";

export const revalidate = 60;

async function getDossierData(slug: string) {
  try {
    const [dossierRes, homeRes] = await Promise.all([
      getApi<DossierPayload>(`/dossiers/${encodePathSegment(slug)}`, { revalidate: 60 }),
      getApi<HomePayload>("/home", { revalidate: 60 }),
    ]);
    return { data: dossierRes.data, shell: homeRes.data };
  } catch {
    notFound();
  }
}

async function getSiteName(): Promise<string> {
  try {
    const { data } = await getApi<HomePayload>("/home", { revalidate: 60 });
    return data.settings?.site_name?.trim() || FALLBACK_SITE_NAME;
  } catch {
    return FALLBACK_SITE_NAME;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const siteName = await getSiteName();
  try {
    const res = await getApi<DossierPayload>(`/dossiers/${encodePathSegment(slug)}`, {
      revalidate: 60,
    });
    const dossier = res.data.dossier;
    return {
      title: `${dossier.title} | پروندهٔ ویژه ${siteName}`,
      description: dossier.description || `پروندهٔ ویژه تحریریه ${siteName}`,
      openGraph: {
        title: dossier.title,
        description: dossier.description || undefined,
        images: dossier.cover_image ? [dossier.cover_image] : [],
      },
    };
  } catch {
    return {
      title: `پروندهٔ ویژه | ${siteName}`,
    };
  }
}

export default async function DossierDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { data, shell } = await getDossierData(slug);
  const { dossier, contents } = data;

  return (
    <SiteShell categories={shell.categories} menus={shell.menus} settings={shell.settings}>
      <main className="dossier-page">
        {/* Luxury Hero Banner */}
        <header className="dossier-hero bg-girih-subtle">
          {dossier.cover_image && (
            <div className="dossier-hero__bg">
              <Image
                src={dossier.cover_image}
                alt={dossier.title}
                fill
                priority
                sizes="100vw"
                className="dossier-hero__img"
                unoptimized
              />
              <div className="dossier-hero__overlay" />
            </div>
          )}

          <div className="shell-container dossier-hero__content">
            <div className="dossier-hero__badge">
              <span className="dossier-hero__badge-dot" />
              <span>پروندهٔ ویژهٔ تحریریه</span>
            </div>

            <h1 className="dossier-hero__title">{dossier.title}</h1>
            {dossier.subtitle && <p className="dossier-hero__subtitle">{dossier.subtitle}</p>}

            {dossier.description && (
              <p className="dossier-hero__description">{dossier.description}</p>
            )}

            {dossier.editor_note && (
              <div className="dossier-editor-note">
                <div className="dossier-editor-note__header">
                  <span className="dossier-editor-note__icon" aria-hidden="true">
                    ✍
                  </span>
                  <span className="dossier-editor-note__label">یادداشت سردبیر</span>
                </div>
                <p className="dossier-editor-note__text">{dossier.editor_note}</p>
              </div>
            )}
          </div>
        </header>

        {/* Articles List */}
        <section className="shell-container dossier-body">
          <div className="section-heading">
            <div>
              <p className="eyebrow">مجموعه روایات پرونده</p>
              <h2>مقالات و تحلیل‌های مرتبط</h2>
            </div>
            <span className="dossier-count-badge">
              {new Intl.NumberFormat("fa-IR").format(contents.length)} مطلب
            </span>
          </div>

          {contents.length === 0 ? (
            <div className="empty-page">
              <p>هنوز مقاله‌ای در این پرونده قرار نگرفته است.</p>
            </div>
          ) : (
            <div className="article-grid">
              {contents.map((article) => (
                <ArticleCard key={article.id} article={article} siteName={shell.settings?.site_name} />
              ))}
            </div>
          )}
        </section>
      </main>
    </SiteShell>
  );
}
