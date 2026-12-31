import type { Metadata } from "next";
import { SiteShell } from "@/components/site-shell";
import { ServicesIconSprite, isServiceIcon } from "@/components/services-icons";
import { ServicesExplorer, type ExplorerService } from "@/components/services-explorer";
import { getApi } from "@/lib/api";
import type { HomePayload } from "@/lib/site-types";
import "@/app/services-page.css";

export const revalidate = 300;
export const dynamic = "force-dynamic";

type ServiceItem = ExplorerService;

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

/**
 * English subtitles fallback (legacy static page values), keyed by Persian
 * title. Used when the backend `en_title` column is not populated yet.
 */
const EN_TITLE_FALLBACK: Record<string, string> = {
  "پایپ‌لاین فاین‌تیون": "FINE-TUNING PIPELINE",
  "پایپ‌لاین بنچمارک": "BENCHMARK PIPELINE",
  "سرویس تبدیل صوت به متن (ASR)": "ASR · SPEECH TO TEXT",
  "استخراج متن از تصویر": "OCR · DOCUMENT INTELLIGENCE",
  "سامانه ارزیابی و بنچمارک RAG": "RAG BENCHMARK PLATFORM",
  "مرکز مدل‌های زبانی": "LLMHUB · MODEL WORKSPACE",
  "پایپ‌لاین تولید داده": "DATASET GENERATION PIPELINE",
  "دروازه API مدل‌ها": "AI MODEL API GATEWAY",
  "سامانه RAG": "RAG SYSTEM",
  "ربات تبدیل صوت به متن (و فیلم به متن)": "VOICE & VIDEO TO TEXT BOT",
  "سایت رادیو": "ISMC RADIO",
  "سایت رگ تقریرات": "TAGHRIRAT RAG",
  "سایت رگ مصباح": "MESBAH RAG",
  "سایت رگ علوم عقلی": "RATIONAL SCIENCES RAG",
  "سایت هوش مصنوعی NLO": "NLO AI PLATFORM",
  "سایت رگ تهذیب": "TAHZIB RAG",
  "سایت رگ مهارت‌خانه طلاب": "SKILLS HOUSE RAG",
  "سرویس هوش مصنوعی آنتولوژی‌میکر (Ontology Maker)": "ONTOLOGY MAKER",
  "ابزار متخصص آنتولوژی (ساخت آنتولوژی)": "ONTOLOGY SPECIALIST TOOL",
};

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

function Icon({ name, className = "icon" }: { name?: string; className?: string }) {
  if (!isServiceIcon(name)) return null;
  return (
    <svg aria-hidden="true" className={className}>
      <use href={`#i-${name}`} />
    </svg>
  );
}

/** Split a title on a separator so the second half renders as a gold span. */
function splitTitleGold(title: string, separator: string): [string, string] {
  const idx = title.indexOf(separator);
  if (idx === -1) return [title, ""];
  return [title.slice(0, idx).trim(), title.slice(idx + separator.length).trim()];
}

export default async function ServicesPage() {
  const [data, homeResult] = await Promise.all([
    fetchServicesPageData(),
    getApi<HomePayload>("/home", { revalidate }).catch(() => null),
  ]);

  const homeData = homeResult?.data;
  const services = (data?.services || []).map((s) => ({
    ...s,
    en_title: s.en_title || EN_TITLE_FALLBACK[s.title] || null,
  }));
  const sections = data?.sections || {};

  const heroSection = sections.hero?.[0];
  const advantagesSection = sections.advantages?.[0];
  const workflowSection = sections.workflow?.[0];
  const ctaSection = sections.cta?.[0];

  const heroTitle = heroSection?.title || FALLBACK_TITLE;
  const heroSubtitle = heroSection?.subtitle || FALLBACK_SUBTITLE;
  const heroContent = heroSection?.content || {};

  const [heroTitlePrefix, heroTitleGold] = splitTitleGold(heroTitle, "برای");

  const heroButtons: Array<{ href: string; text: string; style?: string }> =
    heroContent.buttons?.length
      ? heroContent.buttons
      : [
          { text: "مشاهده خدمات", href: "#services", style: "gold" },
          { text: "چطور شروع کنیم؟", href: "#workflow", style: "outline" },
        ];

  const heroTags: Array<{ icon?: string; text: string }> = heroContent.tags?.length
    ? heroContent.tags
    : [
        { icon: "layers", text: "۱۹ خدمت معرفی‌شده" },
        { icon: "building", text: "راهکارهای سازمانی" },
        { icon: "code", text: "API & AI" },
      ];

  const heroImage = heroContent.image || "/services/assets/ai-core.png";

  const advantagesItems: Array<{ icon?: string; title: string; description: string }> =
    advantagesSection?.content?.items || [];

  const workflowSteps: Array<{ title: string; number?: string; description: string }> =
    workflowSection?.content?.steps || [];

  const [workflowTitlePrefix, workflowTitleGold] = splitTitleGold(
    workflowSection?.title || "از انتخاب سرویس تا شروع کار",
    "تا",
  );

  const ctaContent = ctaSection?.content || {};

  return (
    <SiteShell
      categories={homeData?.categories || []}
      menus={homeData?.menus || []}
      settings={homeData?.settings || null}
    >
      <div className="services-page">
        <ServicesIconSprite />

        {/* ── Hero ── */}
        <section className="svc-hero" aria-labelledby="svc-hero-title">
          <div className="shell-container svc-hero-layout">
            <div className="svc-hero-copy animate-reveal">
              <div className="svc-eyebrow">
                <span className="svc-eyebrow-spark">
                  <Icon name="spark" className="icon icon-xs" />
                </span>
                {heroContent.eyebrow || "مرکز خدمات هوش مصنوعی ISMC"}
              </div>
              <h1 id="svc-hero-title">
                {heroTitleGold ? (
                  <>
                    {heroTitlePrefix}{" "}
                    <span>{heroTitleGold}</span>
                  </>
                ) : (
                  heroTitle
                )}
              </h1>
              <p className="svc-hero-lead">{heroSubtitle}</p>
              <div className="svc-hero-cta">
                {heroButtons.map((btn, i) => (
                  <a
                    key={i}
                    href={btn.href}
                    className={`svc-button ${btn.style === "gold" ? "svc-button-gold" : "svc-button-outline"}`}
                  >
                    {btn.style === "gold" ? <Icon name="arrow" className="icon icon-sm" /> : null}
                    {btn.text}
                    {btn.style !== "gold" ? <Icon name="arrow-up" className="icon icon-sm" /> : null}
                  </a>
                ))}
              </div>
              <div className="svc-hero-tags">
                {heroTags.map((tag, i) => (
                  <span key={i} className={/[A-Za-z]/.test(tag.text) ? "ltr" : undefined}>
                    <Icon name={tag.icon} className="icon icon-sm" /> {tag.text}
                  </span>
                ))}
              </div>
            </div>
            <div
              className="svc-hero-visual animate-reveal"
              aria-label="نمای سه‌بعدی از پردازنده هوش مصنوعی و خدمات اطراف آن"
            >
              <span className="svc-visual-aura" />
              <span className="svc-orbit svc-orbit-one" />
              <span className="svc-orbit svc-orbit-two" />
              <span className="svc-orbit-dot svc-orbit-dot-one" />
              <span className="svc-orbit-dot svc-orbit-dot-two" />
              <img
                src={heroImage}
                alt={heroContent.image_alt || "تصویر مفهومی تراشه هوش مصنوعی با نور طلایی"}
                width={402}
                height={361}
                fetchPriority="high"
              />
              <div className="svc-hero-visual-sign svc-visual-sign-top">
                AI <span>powered</span>
              </div>
              <div className="svc-hero-visual-sign svc-visual-sign-bottom">
                <span className="svc-live-indicator" /> Intelligence Engine
              </div>
            </div>
          </div>
          <div className="shell-container svc-hero-scroll">
            <span className="svc-hero-line" />
            <a href="#services" aria-label="رفتن به فهرست خدمات">
              <Icon name="mouse" className="icon icon-sm" /> برای مشاهده خدمات پایین بروید
            </a>
            <span className="svc-hero-line" />
          </div>
        </section>

        {/* ── Services + filters + search ── */}
        <section className="svc-section svc-services-section" id="services" aria-labelledby="svc-services-title">
          <div className="shell-container">
            <div className="svc-section-heading animate-reveal">
              <span className="svc-section-label">
                <span /> خدمات ما <span />
              </span>
              <h2 id="svc-services-title">
                مجموعه خدمات هوش مصنوعی <em>ISMC</em>
              </h2>
              <p>
                ابزارهای تخصصی برای توسعه، پردازش، ارزیابی و بهره‌برداری از هوش مصنوعی در پروژه‌های
                پژوهشی و سازمانی.
              </p>
            </div>
            <ServicesExplorer services={services} />
          </div>
        </section>

        {/* ── Advantages ── */}
        {advantagesItems.length > 0 && (
          <section className="svc-section svc-advantages-section" id="advantages" aria-labelledby="svc-advantages-title">
            <div className="shell-container">
              <div className="svc-section-heading animate-reveal">
                <span className="svc-section-label">
                  <span /> چرا ISMC؟ <span />
                </span>
                <h2 id="svc-advantages-title">{advantagesSection?.title || "طراحی‌شده برای نیازهای واقعی"}</h2>
                {advantagesSection?.subtitle && <p>{advantagesSection.subtitle}</p>}
              </div>
              <div className="svc-advantages-grid">
                {advantagesItems.map((item, idx) => (
                  <article key={idx} className="svc-advantage animate-reveal" style={{ transitionDelay: `${Math.min(idx, 3) * 55}ms` }}>
                    <span className="svc-advantage-icon">
                      <Icon name={item.icon} />
                    </span>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                  </article>
 ))}
              </div>
            </div>
          </section>
        )}

        {/* ── Workflow ── */}
        {workflowSteps.length > 0 && (
          <section className="svc-workflow-section" id="workflow" aria-labelledby="svc-workflow-title">
            <div className="shell-container svc-workflow-panel animate-reveal">
              <div className="svc-workflow-copy">
                <span className="svc-section-label">مسیر استفاده</span>
                <h2 id="svc-workflow-title">
                  {workflowTitleGold ? (
                    <>
                      {workflowTitlePrefix} <span>{workflowTitleGold}</span>
                    </>
                  ) : (
                    workflowSection?.title || "از انتخاب سرویس تا شروع کار"
                  )}
                </h2>
                {workflowSection?.subtitle && <p>{workflowSection.subtitle}</p>}
                {workflowSection?.content?.link?.href && (
                  <a href={workflowSection.content.link.href} className="svc-inline-link">
                    {workflowSection.content.link.text || "مرور سرویس‌ها"}{" "}
                    <Icon name="arrow" className="icon icon-sm" />
                  </a>
                )}
              </div>
              <ol className="svc-workflow-steps">
                {workflowSteps.map((step, idx) => (
                  <li key={idx}>
                    <span dir="ltr">{step.number || String(idx + 1).padStart(2, "0")}</span>
                    <div>
                      <h3>{step.title}</h3>
                      <p>{step.description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        )}

        {/* ── Closing CTA ── */}
        {ctaSection && (
          <section className="shell-container svc-closing-section" aria-labelledby="svc-closing-title">
            <div className="svc-closing-panel animate-reveal">
              <div className="svc-closing-glow" aria-hidden="true" />
              <div className="svc-closing-copy">
                <span className="svc-section-label">{ctaContent.eyebrow || "همراه مسیر نوآوری"}</span>
                <h2 id="svc-closing-title">{ctaSection.title}</h2>
                {ctaSection.subtitle && <p>{ctaSection.subtitle}</p>}
              </div>
              {ctaContent.button && (
                <a
                  href={ctaContent.button.href || "#services"}
                  className={`svc-button ${ctaContent.button.style === "gold" ? "svc-button-gold" : "svc-button-outline"}`}
                >
                  {ctaContent.button.text || "کاوش خدمات"}{" "}
                  <Icon name="arrow" className="icon icon-sm" />
                </a>
              )}
            </div>
          </section>
        )}
      </div>
    </SiteShell>
  );
}