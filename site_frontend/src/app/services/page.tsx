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
  icon?: string;
  link?: string;
  features?: string[];
};

type AdvantageItem = {
  id: number;
  title: string;
  description: string;
  icon?: string;
};

type WorkflowStep = {
  id: number;
  title: string;
  description: string;
  order: number;
};

type HeroSection = {
  title: string;
  subtitle: string;
  description?: string;
};

type CTASection = {
  title: string;
  description: string;
  button_text?: string;
  button_link?: string;
};

type ServicesPageData = {
  hero?: HeroSection;
  services: ServiceItem[];
  advantages?: AdvantageItem[];
  workflow?: WorkflowStep[];
  cta?: CTASection;
};

const FALLBACK_TITLE = "خدمات هوش مصنوعی";
const FALLBACK_SUBTITLE = "مجموعه‌ای از خدمات هوش مصنوعی برای رشد کسب‌وکار شما";

async function getServicesPageData() {
  try {
    const [pageData, homeData] = await Promise.all([
      getApi<ServicesPageData>("/services-page-data", { revalidate }),
      getApi<HomePayload>("/home", { revalidate }),
    ]);
    return { pageData: pageData.data, homeData: homeData.data };
  } catch (error) {
    console.error("Failed to fetch services page data:", error);
    return {
      pageData: { services: [] } as ServicesPageData,
      homeData: { contents: [], featured: [], categories: [], menus: [], settings: null } as HomePayload,
    };
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const { pageData, homeData } = await getServicesPageData();
  const settings = homeData.settings;

  const title = pageData.hero?.title || settings?.services_title || FALLBACK_TITLE;
  const description = pageData.hero?.subtitle || settings?.services_subtitle || settings?.description || FALLBACK_SUBTITLE;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function ServicesPage() {
  const { pageData, homeData } = await getServicesPageData();
  const settings = homeData.settings;
  const { hero, services, advantages, workflow, cta } = pageData;

  const heroTitle = hero?.title || settings?.services_title || FALLBACK_TITLE;
  const heroSubtitle = hero?.subtitle || settings?.services_subtitle || FALLBACK_SUBTITLE;

  return (
    <SiteShell categories={homeData.categories} menus={homeData.menus} settings={homeData.settings}>
      <div className="services-page">
        {/* Hero Section */}
        <section className="services-hero">
          <div className="shell-container">
            <div className="services-hero__content">
              <p className="eyebrow">مرکز خدمات هوش مصنوعی</p>
              <h1>{heroTitle}</h1>
              <p className="services-hero__subtitle">{heroSubtitle}</p>
              {hero?.description && <p className="services-hero__description">{hero.description}</p>}
              <div className="services-hero__visual">
                <div className="services-hero__placeholder">
                  <span className="services-hero__icon">AI</span>
                  <span className="services-hero__label">Intelligence Engine</span>
                </div>
              </div>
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
                  <article key={service.id} className="service-card" data-category={service.category}>
                    <div className="service-card__header">
                      <span className="service-card__category">{service.category}</span>
                      <div className="service-card__icon">
                        {service.icon && <span className="icon-placeholder">{service.icon}</span>}
                      </div>
                    </div>
                    <h3 className="service-card__title">{service.title}</h3>
                    <p className="service-card__description">{service.description}</p>
                    {service.features && service.features.length > 0 && (
                      <ul className="service-card__features">
                        {service.features.slice(0, 3).map((feature, idx) => (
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
        {advantages && advantages.length > 0 && (
          <section className="advantages-section">
            <div className="shell-container">
              <div className="section-heading">
                <h2>چرا ما؟</h2>
                <p>طراحی‌شده برای نیازهای واقعی سازمان‌ها و پژوهشگران</p>
              </div>
              <div className="advantages-grid">
                {advantages.map((advantage) => (
                  <article key={advantage.id} className="advantage-card">
                    <div className="advantage-card__icon">
                      {advantage.icon && <span className="icon-placeholder">{advantage.icon}</span>}
                    </div>
                    <h3 className="advantage-card__title">{advantage.title}</h3>
                    <p className="advantage-card__description">{advantage.description}</p>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Workflow Section */}
        {workflow && workflow.length > 0 && (
          <section className="workflow-section">
            <div className="shell-container">
              <div className="section-heading">
                <h2>مسیر استفاده</h2>
                <p>از انتخاب سرویس تا شروع کار</p>
              </div>
              <div className="workflow-steps">
                {workflow.map((step) => (
                  <div key={step.id} className="workflow-step">
                    <div className="workflow-step__number">{step.order.toString().padStart(2, "۰")}</div>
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
        {cta && (
          <section className="cta-section">
            <div className="shell-container">
              <div className="cta-panel">
                <h2>{cta.title}</h2>
                <p>{cta.description}</p>
                {cta.button_text && cta.button_link && (
                  <a href={cta.button_link} className="button primary">
                    {cta.button_text}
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
