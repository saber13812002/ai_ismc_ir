import type { Metadata } from "next";
import { SiteShell } from "@/components/site-shell";
import { getApi } from "@/lib/api";
import type { HomePayload } from "@/lib/site-types";

export const revalidate = 300;
export const dynamic = "force-dynamic";

const FALLBACK_TITLE = "خدمات هوش مصنوعی";
const FALLBACK_SUBTITLE = "مجموعه‌ای از خدمات هوش مصنوعی برای رشد کسب‌وکار شما";
const FALLBACK_BODY = "<p>توضیحات خدمات به‌زودی تکمیل می‌شود.</p>";

async function getServicesPageData() {
  try {
    return await getApi<HomePayload>("/home", { revalidate });
  } catch {
    return { data: { contents: [], featured: [], categories: [], menus: [], settings: null } as HomePayload };
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const { data } = await getServicesPageData();
  const settings = data.settings;

  const title = settings?.services_title || FALLBACK_TITLE;
  const description = settings?.services_subtitle || settings?.description || FALLBACK_SUBTITLE;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      ...(settings?.services_icon ? { images: [{ url: settings.services_icon }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(settings?.services_icon ? { images: [settings.services_icon] } : {}),
    },
  };
}

export default async function ServicesPage() {
  const { data } = await getServicesPageData();
  const settings = data.settings;

  const title = settings?.services_title || FALLBACK_TITLE;
  const subtitle = settings?.services_subtitle || FALLBACK_SUBTITLE;
  const icon = settings?.services_icon || null;
  const body = settings?.services_body || FALLBACK_BODY;

  return (
    <SiteShell categories={data.categories} menus={data.menus} settings={data.settings}>
      <main className="shell-container static-page">
        <header className="static-page__header">
          {icon && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={icon}
              alt=""
              aria-hidden="true"
              className="services-page__icon mx-auto mb-6 h-20 w-20 object-contain"
            />
          )}
          <p className="eyebrow">خدمات</p>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </header>
        <div
          className="article-prose prose prose-lg md:prose-xl max-w-3xl mx-auto py-8"
          dangerouslySetInnerHTML={{ __html: body }}
        />
      </main>
    </SiteShell>
  );
}
