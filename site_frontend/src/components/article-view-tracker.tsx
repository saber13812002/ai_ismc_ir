"use client";

import { useEffect } from "react";

const publicApiUrl = (process.env.NEXT_PUBLIC_SITE_API_URL ?? "http://localhost:3001/api/v1").replace(/\/$/, "");

export function ArticleViewTracker({ slug }: { slug: string }) {
  useEffect(() => {
    let tracked = false;
    let timer: number | undefined;

    const track = () => {
      if (tracked) return;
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
