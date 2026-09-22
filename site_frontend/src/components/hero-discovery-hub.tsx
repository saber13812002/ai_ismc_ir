"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import type { Article } from "@/lib/site-types";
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
  articles?: Article[];
  hero?: {
    pulse_title?: string;
    pulse_tag?: string;
  } | null;
}

export function HeroDiscoveryHub({ articles = [], hero }: HeroDiscoveryHubProps) {
  const [activeMode, setActiveMode] = useState<FilterMode>("featured");

  const pulseTitle = hero?.pulse_title || "نبض امروز مرکز مدیریت";
  const pulseTag = hero?.pulse_tag || "#انتخاب_آگاهانه";

  // محاسبه واقعی آمار و داده‌ها بر اساس مقالات موجود
  const { totalArticlesCount, formattedReadTimeText, formattedArticle } = useMemo(() => {
    // ۱. تعداد کل مقالات موجود
    const count = articles.length;

    // ۲. فیلتر مقاله بر اساس حالت انتخابی
    let selectedArticle: Article | null = null;

    if (articles.length > 0) {
      if (activeMode === "short") {
        selectedArticle = articles.find((a) => getReadingTimeMinutes(a) <= 4) || articles[0];
      } else if (activeMode === "deep") {
        selectedArticle = articles.find((a) => getReadingTimeMinutes(a) >= 5) || articles[0];
      } else if (activeMode === "audio") {
        selectedArticle =
          articles.find((a) => a.category?.slug === "podcast" || a.title.includes("پادکست")) || articles[0];
      } else {
        selectedArticle = articles[0];
      }
    }

    // فرمت‌دهی مقاله انتخابی
    let formatted = null;
    if (selectedArticle) {
      const timeMin = getReadingTimeMinutes(selectedArticle);
      const isAudio = selectedArticle.category?.slug === "podcast" || selectedArticle.title.includes("پادکست");
      const readTimeLabel = isAudio
        ? `${toPersianDigits(timeMin)} دقیقه شنیدار`
        : estimateReadingTime(selectedArticle.body, selectedArticle.reading_time);

      formatted = {
        title: selectedArticle.title,
        excerpt: selectedArticle.excerpt || "محتوای برگزیده تحریریه برای مطالعه امروز شما.",
        author: selectedArticle.author?.name || "تحریریه مرکز مدیریت",
        time: readTimeLabel,
        category: selectedArticle.category?.name || "روایت روز",
        slug: `/articles/${selectedArticle.slug}`,
      };
    } else {
      // فال‌بک در صورت عدم وجود هیچ مقاله‌ای در پایگاه داده
      formatted = {
        title: "چگونه فضایی برای رشد فردی و خلاقیت در زندگی روزمره ایجاد کنیم؟",
        excerpt: "راهنمایی پر از ایده و ابزار برای هر زنی که به دنبال تجربه‌های تازه‌تر است.",
        author: "تحریریه مرکز مدیریت",
        time: "۴ دقیقه مطالعه",
        category: "سبک زندگی",
        slug: "#",
      };
    }

    const countText = count > 0 ? `${toPersianDigits(count)} روایت منتشرشده` : "روایت‌های تازه";

    return {
      totalArticlesCount: count,
      formattedReadTimeText: countText,
      formattedArticle: formatted,
    };
  }, [articles, activeMode]);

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
            <span className="hero-hub__stat-text">📖 {formattedReadTimeText}</span>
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

        {/* ۳. کارت پیش‌نمایش کاملا واقعی */}
        <div className="hero-hub__preview-container">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeMode + formattedArticle.title}
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.98 }}
              transition={{ duration: 0.28, ease: "easeOut" }}
              className="hero-hub__card"
            >
              <div className="hero-hub__card-header">
                <span className="hero-hub__card-category">{formattedArticle.category}</span>
                <span className="hero-hub__card-time">⏱️ {formattedArticle.time}</span>
              </div>

              <h3 className="hero-hub__card-title">
                <Link href={formattedArticle.slug}>{formattedArticle.title}</Link>
              </h3>

              <p className="hero-hub__card-excerpt">{formattedArticle.excerpt}</p>

              <div className="hero-hub__card-footer">
                <span className="hero-hub__card-author">✍️ {formattedArticle.author}</span>
                <Link href={formattedArticle.slug} className="hero-hub__card-action">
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
        </div>
      </div>
    </div>
  );
}
