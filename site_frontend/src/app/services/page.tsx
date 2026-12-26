import type { Metadata } from "next";
import { SiteShell } from "@/components/site-shell";
import { getApi } from "@/lib/api";
import type { HomePayload } from "@/lib/site-types";
import "@/app/services-page.css";

export const revalidate = 300;
export const dynamic = "force-dynamic";

type ServiceItem = {
  id: number;
  title: string;
  slug: string;
  description: string;
  details?: string;
  category?: string;
  filter?: string;
  icon?: string;
  link?: string | null;
  uses?: string[];
};

type SectionItem = {
  id: number;
  section_type: string;
  title: string;
  subtitle: string;
  content: Record<string, any>;
};

type ServicesPageApiResponse = {
  services: ServiceItem[];
  sections: {
    hero?: SectionItem[];
    advantages?: SectionItem[];
    workflow?: SectionItem[];
    cta?: SectionItem[];
  };
};

const FALLBACK_TITLE = "خدمات هوش مصنوعی";
const FALLBACK_SUBTITLE = "مجموعه‌ای از خدمات هوش مصنوعی برای رشد کسب‌وکار شما";

const API_BASE = process.env.SITE_API_URL || "http://localhost:8000/api/v1";

async function fetchServicesPageData(): Promise<ServicesPageApiResponse | null> {
  try {
    const url = new URL("services-page-data", `${API_BASE}/`);
    const response = await fetch(url, {
      ...(process.env.NODE_ENV === "development"
        ? { cache: "no-store" as const }
        : { next: { revalidate } }),
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new Error(`API failed: ${response.status}`);
    return (await response.json()) as ServicesPageApiResponse;
  } catch (error) {
    console.error("Failed to fetch services page data:", error);
    return null;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const data = await fetchServicesPageData();
  const heroSection = data?.sections?.hero?.[0];

  const title = heroSection?.title || FALLBACK_TITLE;
  const description = heroSection?.subtitle || FALLBACK_SUBTITLE;

  return {
    title,
    description,
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function ServicesPage() {
  const [data, homeResult] = await Promise.all([
    fetchServicesPageData(),
    getApi<HomePayload>("/home", { revalidate }).catch(() => null),
  ]);

  const homeData = homeResult?.data;
  const services = data?.services || [];
  const sections = data?.sections || {};

  const heroSection = sections.hero?.[0];
  const advantagesSection = sections.advantages?.[0];
  const workflowSection = sections.workflow?.[0];
  const ctaSection = sections.cta?.[0];

  const heroTitle = heroSection?.title || FALLBACK_TITLE;
  const heroSubtitle = heroSection?.subtitle || FALLBACK_SUBTITLE;
  const heroContent = heroSection?.content || {};

  const advantagesItems: Array<{ icon?: string; title: string; description: string }> =
    advantagesSection?.content?.items || [];

  const workflowSteps: Array<{ title: string; number: string; description: string }> =
    workflowSection?.content?.steps || [];

  const ctaContent = ctaSection?.content || {};

  return (
    <SiteShell categories={homeData?.categories || []} menus={homeData?.menus || []} settings={homeData?.settings || null}>
      <div className="services-page">
        {/* Hero Section */}
        <section className="services-hero">
          <div className="shell-container">
            <div className="services-hero__content">
              {heroContent.eyebrow && <p className="eyebrow">{heroContent.eyebrow}</p>}
              <h1>{heroTitle}</h1>
              <p className="services-hero__subtitle">{heroSubtitle}</p>
              {heroContent.image && (
                <div className="services-hero__visual">
                  <img src={heroContent.image} alt={heroContent.image_alt || heroTitle} />
                </div>
              )}
              {heroContent.buttons && heroContent.buttons.length > 0 && (
                <div className="services-hero__actions">
                  {heroContent.buttons.map((btn: { href: string; text: string; style?: string }, i: number) => (
                    <a key={i} href={btn.href} className={`button ${btn.style === "gold" ? "primary" : "outline"}`}>
                      {btn.text}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Services Section */}
        <section className="services-section">
          <div className="shell-container">
            <div className="section-heading">
              <h2>خدمات ما</h2>
              <p>ابزارهای تخصصی برای توسعه، پردازش، ارزیابی و بهره‌برداری از هوش مصنوعی</p>
            </div>

            {/* Filter Buttons */}
            <div className="services-filters">
              <button className="filter-btn is-active" data-filter="all">همه خدمات</button>
              <button className="filter-btn" data-filter="model">توسعه و ارزیابی</button>
              <button className="filter-btn" data-filter="media">پردازش صوت و تصویر</button>
              <button className="filter-btn" data-filter="platform">دانش و زیرساخت</button>
            </div>

            {/* Services Grid */}
            <div className="services-grid">
              {services.length > 0 ? (
                services.map((service) => (
                  <article key={service.id} className="service-card" data-category={service.filter || service.category}>
                    <div className="service-card__header">
                      <span className="service-card__category">{service.category}</span>
                      {service.icon && (
                        <div className="service-card__icon">
                          <span className="icon-placeholder">{service.icon}</span>
                        </div>
                      )}
                    </div>
                    <h3 className="service-card__title">{service.title}</h3>
                    <p className="service-card__description">{service.description}</p>
                    {service.uses && service.uses.length > 0 && (
                      <ul className="service-card__features">
                        {service.uses.slice(0, 3).map((feature, idx) => (
                          <li key={idx}>{feature}</li>
                        ))}
                      </ul>
                    )}
                    <div className="service-card__footer">
                      {service.link ? (
                        <a href={service.link} target="_blank" rel="noopener noreferrer" className="service-card__link">
                          مشاهده سرویس
                        </a>
                      ) : (
                        <span className="service-card__pending">به‌زودی</span>
                      )}
                    </div>
                  </article>
                ))
              ) : (
                <div className="services-empty">
                  <p>هیچ خدمتی یافت نشد.</p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Advantages Section */}
        {advantagesItems.length > 0 && (
          <section className="advantages-section">
            <div className="shell-container">
              <div className="section-heading">
                <h2>{advantagesSection?.title || "چرا ما؟"}</h2>
                {advantagesSection?.subtitle && <p>{advantagesSection.subtitle}</p>}
              </div>
              <div className="advantages-grid">
                {advantagesItems.map((item, idx) => (
                  <article key={idx} className="advantage-card">
                    {item.icon && (
                      <div className="advantage-card__icon">
                        <span className="icon-placeholder">{item.icon}</span>
                      </div>
                    )}
                    <h3 className="advantage-card__title">{item.title}</h3>
                    <p className="advantage-card__description">{item.description}</p>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Workflow Section */}
        {workflowSteps.length > 0 && (
          <section className="workflow-section">
            <div className="shell-container">
              <div className="section-heading">
                <h2>{workflowSection?.title || "مسیر استفاده"}</h2>
                {workflowSection?.subtitle && <p>{workflowSection.subtitle}</p>}
              </div>
              <div className="workflow-steps">
                {workflowSteps.map((step, idx) => (
                  <div key={idx} className="workflow-step">
                    <div className="workflow-step__number">{step.number || String(idx + 1).padStart(2, "۰")}</div>
                    <div className="workflow-step__content">
                      <h3>{step.title}</h3>
                      <p>{step.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* CTA Section */}
        {ctaSection && (
          <section className="cta-section">
            <div className="shell-container">
              <div className="cta-panel">
                <h2>{ctaSection.title}</h2>
                <p>{ctaSection.subtitle}</p>
                {ctaContent.button && (
                  <a href={ctaContent.button.href} className={`button ${ctaContent.button.style === "gold" ? "primary" : ""}`}>
                    {ctaContent.button.text}
                  </a>
                )}
              </div>
            </div>
          </section>
        )}
      </div>
    </SiteShell>
  );
}
