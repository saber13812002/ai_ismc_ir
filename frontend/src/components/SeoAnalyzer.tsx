"use client";

import { useMemo } from "react";

interface SeoAnalyzerProps {
  title: string;
  metaTitle: string;
  metaDescription: string;
  excerpt: string;
  body: string;
}

interface CheckItem {
  label: string;
  status: "pass" | "warn" | "fail" | "info";
  detail: string;
}

export default function SeoAnalyzer({
  title,
  metaTitle,
  metaDescription,
  excerpt,
  body,
}: SeoAnalyzerProps) {
  const checks = useMemo<CheckItem[]>(() => {
    const items: CheckItem[] = [];

    // ── تعداد کلمات محتوا ──
    const strippedBody = body.replace(/<[^>]*>/g, "").trim();
    const wordCount = strippedBody
      ? strippedBody.split(/\s+/).filter(Boolean).length
      : 0;

    if (wordCount === 0) {
      items.push({
        label: "تعداد کلمات محتوا",
        status: "fail",
        detail: "محتوا خالی است",
      });
    } else if (wordCount < 300) {
      items.push({
        label: "تعداد کلمات محتوا",
        status: "warn",
        detail: `${wordCount.toLocaleString("fa-IR")} کلمه — کمتر از ۳۰۰ کلمه توصیه نمی‌شود`,
      });
    } else {
      items.push({
        label: "تعداد کلمات محتوا",
        status: "pass",
        detail: `${wordCount.toLocaleString("fa-IR")} کلمه`,
      });
    }

    // ── طول عنوان ──
    const effectiveTitle = metaTitle || title;
    const titleLen = effectiveTitle.length;

    if (titleLen === 0) {
      items.push({
        label: "عنوان صفحه",
        status: "fail",
        detail: "عنوانی وارد نشده",
      });
    } else if (titleLen <= 50) {
      items.push({
        label: "طول عنوان",
        status: "pass",
        detail: `${titleLen} کاراکتر — مناسب`,
      });
    } else if (titleLen <= 65) {
      items.push({
        label: "طول عنوان",
        status: "warn",
        detail: `${titleLen} کاراکتر — کمی بلند است (حداکثر ۵۰ توصیه می‌شود)`,
      });
    } else {
      items.push({
        label: "طول عنوان",
        status: "fail",
        detail: `${titleLen} کاراکتر — خیلی بلند است و در نتایج بریده می‌شود`,
      });
    }

    // ── توضیحات متا ──
    const descLen = metaDescription.length;

    if (descLen === 0) {
      items.push({
        label: "توضیحات متا",
        status: "warn",
        detail: "توضیحاتی وارد نشده — گوگل خودش متنی انتخاب می‌کند",
      });
    } else if (descLen >= 120 && descLen <= 160) {
      items.push({
        label: "طول توضیحات متا",
        status: "pass",
        detail: `${descLen} کاراکتر — مناسب`,
      });
    } else if (descLen < 120) {
      items.push({
        label: "طول توضیحات متا",
        status: "warn",
        detail: `${descLen} کاراکتر — کمی کوتاه است (۱۲۰–۱۶۰ توصیه می‌شود)`,
      });
    } else {
      items.push({
        label: "طول توضیحات متا",
        status: "fail",
        detail: `${descLen} کاراکتر — خیلی بلند است و بریده می‌شود`,
      });
    }

    // ── خلاصه ──
    if (excerpt.trim().length === 0) {
      items.push({
        label: "خلاصه محتوا",
        status: "info",
        detail: "خلاصه‌ای وارد نشده",
      });
    } else {
      items.push({
        label: "خلاصه محتوا",
        status: "pass",
        detail: `${excerpt.trim().length} کاراکتر`,
      });
    }

    return items;
  }, [title, metaTitle, metaDescription, excerpt, body]);

  const score = useMemo(() => {
    const pass = checks.filter((c) => c.status === "pass").length;
    return Math.round((pass / checks.length) * 100);
  }, [checks]);

  const scoreColor =
    score >= 80
      ? "text-green-600"
      : score >= 50
        ? "text-amber-600"
        : "text-red-600";

  const statusIcon = (s: CheckItem["status"]) => {
    switch (s) {
      case "pass":
        return <span className="text-green-500">✓</span>;
      case "warn":
        return <span className="text-amber-500">⚠</span>;
      case "fail":
        return <span className="text-red-500">✗</span>;
      case "info":
        return <span className="text-gray-400">ℹ</span>;
    }
  };

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <div className="px-4 py-3 bg-gray-50 flex items-center justify-between">
        <span className="text-sm font-medium text-gray-700">
          📊 تحلیلگر SEO
        </span>
        <span className={`text-sm font-bold ${scoreColor}`}>{score}%</span>
      </div>

      {/* نوار پیشرفت */}
      <div className="h-1 bg-gray-100">
        <div
          className={`h-full transition-all duration-500 ${
            score >= 80
              ? "bg-green-500"
              : score >= 50
                ? "bg-amber-500"
                : "bg-red-500"
          }`}
          style={{ width: `${score}%` }}
        />
      </div>

      <div className="divide-y divide-gray-100">
        {checks.map((item, i) => (
          <div
            key={i}
            className="px-4 py-2.5 flex items-start gap-2 text-sm"
          >
            <span className="mt-0.5 shrink-0">{statusIcon(item.status)}</span>
            <div className="min-w-0">
              <span className="font-medium text-gray-700">{item.label}</span>
              <span className="text-gray-500 mr-2">{item.detail}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
