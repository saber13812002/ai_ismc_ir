import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArchivePage } from "@/components/archive-page";
import { SiteShell } from "@/components/site-shell";
import { encodePathSegment, getApi } from "@/lib/api";
import { FALLBACK_SITE_NAME } from "@/lib/site-brand";
import type { CategoryArchivePayload, HomePayload } from "@/lib/site-types";

export const revalidate = 60;

async function getCategoryData(slug: string) {
  try {
    return await Promise.all([
      getApi<CategoryArchivePayload>(`/categories/${encodePathSegment(slug)}`, { revalidate }),
      getApi<HomePayload>("/home", { revalidate }),
    ]);
  } catch {
    notFound();
  }
}

async function getSiteName(): Promise<string> {
  try {
    const { data } = await getApi<HomePayload>("/home", { revalidate });
    return data.settings?.site_name?.trim() || FALLBACK_SITE_NAME;
  } catch {
    return FALLBACK_SITE_NAME;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const siteName = await getSiteName();

  try {
    const { data } = await getApi<CategoryArchivePayload>(`/categories/${encodePathSegment(slug)}`, { revalidate });
    return {
      title: `${data.category.name} | ${siteName}`,
      description: data.category.description || `خواندنی‌های دسته‌بندی ${data.category.name} در ${siteName}`,
    };
  } catch {
    return { title: `دسته‌بندی | ${siteName}` };
  }
}

export default async function CategoryArchivePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [{ data: archive }, { data: shell }] = await getCategoryData(slug);

  return (
    <SiteShell categories={shell.categories} menus={shell.menus} settings={shell.settings}>
      <ArchivePage
        articles={archive.contents}
        description={archive.category.description}
        eyebrow="دسته‌بندی"
        title={archive.category.name}
      />
    </SiteShell>
  );
}
