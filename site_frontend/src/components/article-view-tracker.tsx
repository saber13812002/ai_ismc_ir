"use client";

import { useEffect } from "react";

// همیشه relative به origin فعلی صفحه (/api/v1) — در سمت سرور با rewrite
// next.config.ts به API داخلی فوروارد می‌شود. هیچ آدرس bake‌شده‌ای در JS
// مرورگر نباشد تا از هر دامنه‌ای یکسان کار کند (مثل پنل ادمین).
const publicApiUrl = "/api/v1";

export function ArticleViewTracker({ slug }: { slug: string }) {
  useEffect(() => {
    let tracked = false;
    let timer: number | undefined;

    const track = () => {
      if (tracked || !publicApiUrl) return;
      tracked = true;
      void fetch(`${publicApiUrl}/articles/${encodeURIComponent(slug)}/view`, {
        method: "POST",
        headers: { Accept: "application/json" },
        keepalive: true,
      });
    };

    const scheduleTracking = () => {
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(track, 3000);
    };

    scheduleTracking();
    window.addEventListener("scroll", scheduleTracking, { passive: true });

    return () => {
      if (timer) window.clearTimeout(timer);
      window.removeEventListener("scroll", scheduleTracking);
    };
  }, [slug]);

  return null;
}
