"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import type { ArticleReactions } from "@/lib/site-types";

type ReactionType = "thoughtful" | "inspiring" | "informative";

interface EditorialReactionsProps {
  slug: string;
  initialReactions?: ArticleReactions;
}

const REACTION_ITEMS: {
  type: ReactionType;
  label: string;
  icon: string;
  description: string;
}[] = [
  {
    type: "thoughtful",
    label: "تأمل‌برانگیز",
    icon: "💭",
    description: "مفهومی عمیق و تفکربرانگیز",
  },
  {
    type: "inspiring",
    label: "الهام‌بخش",
    icon: "✨",
    description: "ایجاد انگیزه و زاویه‌دیدی تازه",
  },
  {
    type: "informative",
    label: "آگاهی‌بخش",
    icon: "💡",
    description: "افزایش بینش و دانش تحلیلی",
  },
];

export function EditorialReactions({ slug, initialReactions }: EditorialReactionsProps) {
  const [reactions, setReactions] = useState<ArticleReactions>(
    initialReactions || { thoughtful: 0, inspiring: 0, informative: 0 }
  );
  const [selectedReaction, setSelectedReaction] = useState<ReactionType | null>(null);
  const [loadingType, setLoadingType] = useState<ReactionType | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(`shahrbano_react_${slug}`);
      if (saved && (saved === "thoughtful" || saved === "inspiring" || saved === "informative")) {
        setSelectedReaction(saved as ReactionType);
      }
    } catch {
      // ignore localStorage errors
    }
  }, [slug]);

  const handleReact = async (type: ReactionType) => {
    if (loadingType || selectedReaction === type) return;

    setLoadingType(type);
    const prevSelected = selectedReaction;
    setSelectedReaction(type);

    // Optimistic UI update: کم کردن از رای قبلی و اضافه کردن به رای جدید
    setReactions((prev) => {
      const next = { ...prev };
      if (prevSelected && next[prevSelected]) {
        next[prevSelected] = Math.max(0, next[prevSelected] - 1);
      }
      next[type] = (next[type] || 0) + 1;
      return next;
    });

    try {
      const apiBase = process.env.NEXT_PUBLIC_SITE_API_URL || "/api/v1";
      const res = await fetch(`${apiBase}/articles/${encodeURIComponent(slug)}/react`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.reactions) {
          setReactions(data.reactions);
        }
        try {
          localStorage.setItem(`shahrbano_react_${slug}`, type);
        } catch {
          // ignore localStorage errors
        }
      } else {
        // Revert on failure
        setSelectedReaction(prevSelected);
      }
    } catch {
      setSelectedReaction(prevSelected);
    } finally {
      setLoadingType(null);
    }
  };

  return (
    <section className="editorial-reactions" aria-label="واکنش‌های تحریریه‌ای">
      <div className="editorial-reactions__inner">
        <div className="editorial-reactions__header">
          <span className="editorial-reactions__eyebrow">بازخورد خوانندگان</span>
          <h3 className="editorial-reactions__title">برداشت شما از این روایت چه بود؟</h3>
        </div>

        <div className="editorial-reactions__grid">
          {REACTION_ITEMS.map((item) => {
            const isSelected = selectedReaction === item.type;
            const isLoading = loadingType === item.type;
            const count = reactions[item.type] || 0;

            return (
              <motion.button
                key={item.type}
                type="button"
                onClick={() => handleReact(item.type)}
                disabled={isLoading}
                whileHover={{ scale: 1.025, y: -2 }}
                whileTap={{ scale: 0.96 }}
                transition={{ type: "spring", stiffness: 400, damping: 22 }}
                className={`editorial-reaction-btn ${isSelected ? "editorial-reaction-btn--active" : ""}`}
                aria-pressed={isSelected}
                title={item.description}
              >
                <span className="editorial-reaction-btn__icon" aria-hidden="true">
                  {item.icon}
                </span>
                <span className="editorial-reaction-btn__label">{item.label}</span>
                {count > 0 && (
                  <motion.span
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="editorial-reaction-btn__badge"
                  >
                    {new Intl.NumberFormat("fa-IR").format(count)}
                  </motion.span>
                )}
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
