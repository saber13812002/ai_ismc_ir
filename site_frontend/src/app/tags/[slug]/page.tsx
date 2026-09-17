import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArchivePage } from "@/components/archive-page";
import { SiteShell } from "@/components/site-shell";
import { encodePathSegment, getApi } from "@/lib/api";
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

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;

  try {
    const { data } = await getApi<TagArchivePayload>(`/tags/${encodePathSegment(slug)}`, { revalidate });
    return {
      title: `${data.tag.name} | شهربانو`,
      description: data.tag.description || `خواندنی‌های مرتبط با ${data.tag.name} در شهربانو`,
    };
  } catch {
    return { title: "برچسب | شهربانو" };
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
