import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArchivePage } from "@/components/archive-page";
import { SiteShell } from "@/components/site-shell";
import { encodePathSegment, getApi } from "@/lib/api";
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

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;

  try {
    const { data } = await getApi<CategoryArchivePayload>(`/categories/${encodePathSegment(slug)}`, { revalidate });
    return {
      title: `${data.category.name} | مرکز مدیریت`,
      description: data.category.description || `خواندنی‌های دسته‌بندی ${data.category.name} در مرکز مدیریت`,
    };
  } catch {
    return { title: "دسته‌بندی | مرکز مدیریت" };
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
