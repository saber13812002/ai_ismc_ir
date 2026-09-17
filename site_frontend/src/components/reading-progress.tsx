"use client";

import { useEffect, useState } from "react";

export function ReadingProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = 0;

    const updateProgress = () => {
      const body = document.querySelector<HTMLElement>("[data-article-body]");
      if (!body) return;

      const articleTop = body.getBoundingClientRect().top + window.scrollY;
      const scrollableDistance = Math.max(1, body.offsetHeight - window.innerHeight * 0.35);
      const nextProgress = Math.min(100, Math.max(0, ((window.scrollY - articleTop + window.innerHeight * 0.35) / scrollableDistance) * 100));
      setProgress(Math.round(nextProgress));
    };

    const requestUpdate = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(updateProgress);
    };

    requestUpdate();
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", requestUpdate);
      window.removeEventListener("resize", requestUpdate);
    };
  }, []);

  return (
    <div aria-label="پیشرفت مطالعه" aria-valuemax={100} aria-valuemin={0} aria-valuenow={progress} className="reading-progress" role="progressbar">
      <span style={{ transform: `scaleX(${progress / 100})` }} />
    </div>
  );
}
