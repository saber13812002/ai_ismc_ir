import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteShell } from "@/components/site-shell";
import { ServicesIconSprite, isServiceIcon } from "@/components/services-icons";
import { getApi } from "@/lib/api";
import type { HomePayload } from "@/lib/site-types";
import "@/app/services-page.css";

export const revalidate = 300;

type ServiceDetail = {
  id: number;
  title: string;
  en_title?: string | null;
  slug: string;
  description: string;
  details?: string | null;
  category?: string | null;
  filter?: string | null;
  icon?: string | null;
  link?: string | null;
  uses?: string[] | null;
  is_published?: boolean;
  published_at?: string | null;
  access_mode?: string | null;
  related_contents?: Array<{
    id: number;
    title: string;
    slug: string;
    excerpt?: string | null;
    cover_image?: string | null;
    published_at?: string | null;
    relation_type?: string;
  }>;
};

const API_BASE = process.env.SITE_API_URL || "http://localhost:8000/api/v1";

async function fetchService(slug: string): Promise<ServiceDetail | null> {
  try {
    const url = new URL(`services/${slug}`, `${API_BASE}/`);
    const response = await fetch(url, {
      ...(process.env.NODE_ENV === "development"
        ? { cache: "no-store" as const }
        : { next: { revalidate } }),
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      if (response.status === 404) return null;
      throw new Error(`API failed: ${response.status}`);
    }
    const payload = await response.json();
    return payload.data as ServiceDetail;
  } catch (error) {
    console.error("Failed to fetch service:", error);
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const service = await fetchService(slug);

  if (!service) {
    return {
      title: "سرویس پیدا نشد",
    };
  }

  return {
    title: `${service.title} | خدمات هوش مصنوعی`,
    description: service.description,
    openGraph: {
      title: service.title,
      description: service.description,
      type: "website",
    },
  };
}

function Icon({ name, className = "icon" }: { name?: string; className?: string }) {
  if (!isServiceIcon(name)) return null;
  return (
    <svg aria-hidden="true" className={className}>
      <use href={`#i-${name}`} />
    </svg>
  );
}

function publishState(s: ServiceDetail): "coming_soon" | "private" | "published" {
  if (s.is_published === false) {
    if (s.access_mode === "private") return "private";
    if (s.access_mode === "coming_soon") return "coming_soon";
    return "coming_soon";
  }
  return "published";
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  
  const [service, homeResult] = await Promise.all([
    fetchService(slug),
    getApi<HomePayload>("/home", { revalidate }).catch(() => null),
  ]);

  if (!service) {
    notFound();
  }

  const homeData = homeResult?.data;
  const state = publishState(service);

  return (
    <SiteShell
      categories={homeData?.categories || []}
      menus={homeData?.menus || []}
      settings={homeData?.settings || null}
    >
      <ServicesIconSprite />
      <div className="services-page" dir="rtl">
        <div className="svc-detail-page">
          <div className="svc-detail-header">
            <div className="svc-detail-icon">
              <Icon name={service.icon ?? "layers"} className="icon icon-xl" />
            </div>
            <div className="svc-detail-title-group">
              <h1 className="svc-detail-title">{service.title}</h1>
              {service.en_title && (
                <div className="svc-detail-en" dir="ltr">
                  {service.en_title}
                </div>
              )}
              {service.category && (
                <span className="svc-detail-category">{service.category}</span>
              )}
              {state !== "published" && (
                <span
                  className={`svc-detail-badge${state === "private" ? " is-private" : ""}`}
                >
                  {state === "private" ? "پابلیک نیست" : "به زودی"}
                </span>
              )}
            </div>
          </div>

          <div className="svc-detail-content">
            <section className="svc-detail-section">
              <h2>توضیحات</h2>
              <p>{service.details || service.description}</p>
            </section>

            {service.uses && service.uses.length > 0 && (
              <section className="svc-detail-section">
                <h2>موارد استفاده</h2>
                <ul className="svc-detail-uses">
                  {service.uses.map((use, i) => (
                    <li key={i}>{use}</li>
                  ))}
                </ul>
              </section>
            )}

            {service.link && state === "published" && (
              <section className="svc-detail-section">
                <a
                  className="svc-button svc-button-gold svc-detail-action"
                  href={service.link}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  ورود به سرویس <Icon name="arrow-up" className="icon icon-sm" />
                </a>
              </section>
            )}

            {state === "private" && (
              <section className="svc-detail-section">
                <div className="svc-detail-notice">
                  <Icon name="info" className="icon" />
                  <span>این سرویس هنوز پابلیک نیست؛ اطلاع‌رسانی از طریق همین مسیر انجام می‌شود.</span>
                </div>
              </section>
            )}

            {state === "coming_soon" && (
              <section className="svc-detail-section">
                <div className="svc-detail-notice">
                  <Icon name="info" className="icon" />
                  <span>
                    این سرویس به‌زودی منتشر می‌شود؛ برای دریافت اطلاع‌رسانی وارد شوید.
                  </span>
                </div>
                <a
                  className="svc-button svc-button-outline"
                  href={`/notify?service=${encodeURIComponent(service.slug)}`}
                >
                  اطلاع‌رسانی برای انتشار <Icon name="arrow-up" className="icon icon-sm" />
                </a>
              </section>
            )}

            {service.related_contents && service.related_contents.length > 0 && (
              <section className="svc-detail-section">
                <h2>اخبار و مقالات مرتبط</h2>
                <div className="svc-detail-related">
                  {service.related_contents.map((content) => (
                    <a
                      key={content.id}
                      href={`/articles/${content.slug}`}
                      className="svc-related-card"
                    >
                      {content.cover_image && (
                        <div className="svc-related-image">
                          <img src={content.cover_image} alt={content.title} />
                        </div>
                      )}
                      <div className="svc-related-content">
                        <h3>{content.title}</h3>
                        {content.excerpt && <p>{content.excerpt}</p>}
                        {content.published_at && (
                          <time dateTime={content.published_at}>
                            {new Date(content.published_at).toLocaleDateString("fa-IR")}
                          </time>
                        )}
                      </div>
                    </a>
                  ))}
                </div>
              </section>
            )}
          </div>

          <div className="svc-detail-footer">
            <a href="/services" className="svc-button svc-button-outline">
              بازگشت به همه خدمات
            </a>
          </div>
        </div>
      </div>
    </SiteShell>
  );
}