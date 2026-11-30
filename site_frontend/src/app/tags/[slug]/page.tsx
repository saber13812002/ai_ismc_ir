import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArchivePage } from "@/components/archive-page";
import { SiteShell } from "@/components/site-shell";
import { encodePathSegment, getApi } from "@/lib/api";
import { FALLBACK_SITE_NAME } from "@/lib/site-brand";
import type { HomePayload, TagArchivePayload } from "@/lib/site-types";

export const revalidate = 60;

async function getTagData(slug: string) {
  try {
    return await Promise.all([
      getApi<TagArchivePayload>(`/tags/${encodePathSegment(slug)}`, { revalidate }),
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
    const { data } = await getApi<TagArchivePayload>(`/tags/${encodePathSegment(slug)}`, { revalidate });
    return {
      title: `${data.tag.name} | ${siteName}`,
      description: data.tag.description || `خواندنی‌های مرتبط با ${data.tag.name} در ${siteName}`,
    };
  } catch {
    return { title: `برچسب | ${siteName}` };
  }
}

export default async function TagArchivePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [{ data: archive }, { data: shell }] = await getTagData(slug);

  return (
    <SiteShell categories={shell.categories} menus={shell.menus} settings={shell.settings}>
      <ArchivePage
        articles={archive.contents}
        description={archive.tag.description}
        eyebrow="برچسب"
        title={archive.tag.name}
      />
    </SiteShell>
  );
}
