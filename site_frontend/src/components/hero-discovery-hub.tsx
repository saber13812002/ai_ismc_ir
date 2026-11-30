"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import type { Article, PulseArticle } from "@/lib/site-types";
import { GirihBackdrop } from "@/components/ui/GirihBackdrop";
import { estimateReadingTime } from "@/lib/reading-time";

type FilterMode = "short" | "deep" | "audio" | "featured";

interface FilterOption {
  id: FilterMode;
  label: string;
  icon: string;
  badge: string;
}

const filterOptions: FilterOption[] = [
  { id: "short", label: "کوتاه‌خوان", icon: "☕", badge: "زیر ۴ دقیقه" },
  { id: "deep", label: "روایت عمیق", icon: "📖", badge: "+۵ دقیقه" },
  { id: "audio", label: "شنیدنی", icon: "🎧", badge: "پادکست" },
  { id: "featured", label: "پیشنهاد روز", icon: "✦", badge: "منتخب" },
];

/** تبدیل اعداد انگلیسی به فارسی */
function toPersianDigits(n: number | string): string {
  const farsiDigits = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
  return n.toString().replace(/\d/g, (x) => farsiDigits[parseInt(x)]);
}

/** استخراج زمان مطالعه عددی از مقاله */
function getReadingTimeMinutes(article: Article): number {
  if (article.body) {
    const text = article.body.replace(/<[^>]*>/g, " ").trim();
    const words = text.split(/\s+/u).filter(Boolean).length;
    if (words > 0) {
      return Math.max(1, Math.ceil(words / 250));
    }
  }
  if (article.reading_time) {
    const match = article.reading_time.match(/\d+/);
    if (match) return parseInt(match[0], 10);
  }
  return 3;
}

interface HeroDiscoveryHubProps {
  /**
   * نقشهٔ «نبض امروز» از سمت API: برای هر تب، آخرین پستی که ادمین تیک خورده.
   * اگر پستی تیک نخورده باشد، سمت API جدیدترین پست را فرستاده (فال‌بک).
   */
  pulse?: {
    has_content?: boolean;
    short?: PulseArticle;
    deep?: PulseArticle;
    audio?: PulseArticle;
    featured?: PulseArticle;
  } | null;
  hero?: {
    pulse_title?: string;
    pulse_tag?: string;
  } | null;
  siteName?: string;
}

export function HeroDiscoveryHub({ pulse, hero, siteName }: HeroDiscoveryHubProps) {
  const [activeMode, setActiveMode] = useState<FilterMode>("featured");

  const pulseTitle = hero?.pulse_title || "نبض امروز " + (siteName || "مرکز مدیریت");
  const pulseTag = hero?.pulse_tag || "#انتخاب_آگاهانه";

  // هر تب مستقیماً از دادهٔ سمت سرور می‌گیرد (آخرین تیک ادمین)
  const pulseByTab: Record<FilterMode, PulseArticle | null> = {
    short: pulse?.short ?? null,
    deep: pulse?.deep ?? null,
    audio: pulse?.audio ?? null,
    featured: pulse?.featured ?? null,
  };
  const selectedArticle: PulseArticle | null = pulseByTab[activeMode];

  const hasAnyContent = (pulse?.has_content ?? false) || selectedArticle !== null;

  // فرمت‌دهی مقاله انتخابی
  let formatted: {
    title: string;
    excerpt: string;
    author: string;
    time: string;
    category: string;
    slug: string;
  } | null = null;

  if (selectedArticle) {
    const timeMin = getReadingTimeMinutes(selectedArticle);
    const isAudio =
      activeMode === "audio" ||
      selectedArticle.category?.slug === "podcast" ||
      selectedArticle.title.includes("پادکست");
    const readTimeLabel = isAudio
      ? `${toPersianDigits(timeMin)} دقیقه شنیدار`
      : estimateReadingTime(selectedArticle.body, selectedArticle.reading_time);

    formatted = {
      title: selectedArticle.title,
      excerpt: selectedArticle.excerpt || "محتوای برگزیده تحریریه برای مطالعه امروز شما.",
      author: selectedArticle.author?.name || "تحریریه " + (siteName || "مرکز مدیریت"),
      time: readTimeLabel,
      category: selectedArticle.category?.name || "روایت روز",
      slug: `/articles/${selectedArticle.slug}`,
    };
  }

  // اگر اصلاً هیچ پست منتشرشده‌ای وجود ندارد → حالت خالی
  const isEmpty = !hasAnyContent || !formatted;

  // شمارش روایت‌های منتشرشده (برای نوار بالای باکس)
  const totalArticlesCount = selectedArticle ? 1 : 0;
  const countText = totalArticlesCount > 0
    ? `${toPersianDigits(totalArticlesCount)} روایت برگزیده امروز`
    : "در انتظار انتشار روایت";

  return (
    <div className="hero-hub-wrapper">
      <div className="hero-hub">
        <GirihBackdrop className="hero-hub__girih" />

        {/* ۱. نبض واقعی مجله */}
        <div className="hero-hub__pulse-bar">
          <div className="hero-hub__pulse-badge">
            <span className="hero-hub__pulse-dot" />
            <span className="hero-hub__pulse-text">{pulseTitle}</span>
          </div>
          <div className="hero-hub__pulse-stats">
            <span className="hero-hub__tag">{pulseTag}</span>
            <span className="hero-hub__stat-divider">•</span>
            <span className="hero-hub__stat-text">📖 {countText}</span>
          </div>
        </div>

        {/* ۲. مدار انتخاب زمان و فرمت مطالعه */}
        <div className="hero-hub__selector-section">
          <p className="hero-hub__selector-title">چقدر زمان داری؟</p>
          <div className="hero-hub__orbit-grid">
            {filterOptions.map((opt) => {
              const isActive = activeMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setActiveMode(opt.id)}
                  className={`hero-hub__orbit-btn ${isActive ? "hero-hub__orbit-btn--active" : ""}`}
                >
                  <span className="hero-hub__orbit-icon">{opt.icon}</span>
                  <span className="hero-hub__orbit-label">{opt.label}</span>
                  {isActive && (
                    <motion.div
                      layoutId="activeOrbitHighlight"
                      className="hero-hub__orbit-pill"
                      transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* ۳. کارت پیش‌نمایش (از دادهٔ واقعی نبض امروز) */}
        <div className="hero-hub__preview-container">
          {isEmpty ? (
            <div className="hero-hub__empty">
              <span className="hero-hub__empty-icon" aria-hidden="true">✦</span>
              <p className="hero-hub__empty-title">محتوایی هنوز وجود ندارد</p>
              <p className="hero-hub__empty-desc">
                به‌زودی جدیدترین روایت‌های تحریریه در این تب منتشر می‌شود.
              </p>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeMode + (formatted ? formatted.title : "")}
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12, scale: 0.98 }}
                transition={{ duration: 0.28, ease: "easeOut" }}
                className="hero-hub__card"
              >
                <div className="hero-hub__card-header">
                  <span className="hero-hub__card-category">{formatted!.category}</span>
                  <span className="hero-hub__card-time">⏱️ {formatted!.time}</span>
                </div>

                <h3 className="hero-hub__card-title">
                  <Link href={formatted!.slug}>{formatted!.title}</Link>
                </h3>

                <p className="hero-hub__card-excerpt">{formatted!.excerpt}</p>

                <div className="hero-hub__card-footer">
                  <span className="hero-hub__card-author">✍️ {formatted!.author}</span>
                  <Link href={formatted!.slug} className="hero-hub__card-action">
                    <span>ورود به روایت</span>
                    <span className="hero-hub__action-badge">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M19 12H5M12 19l-7-7 7-7" />
                      </svg>
                      <span className="hero-hub__action-spark" aria-hidden="true">✦</span>
                    </span>
                  </Link>
                </div>
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </div>
    </div>
  );
}
