"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

interface ArticleImageLightboxProps {
  children: React.ReactNode;
}

interface ActiveImage {
  src: string;
  alt: string;
}

export function ArticleImageLightbox({ children }: ArticleImageLightboxProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeImage, setActiveImage] = useState<ActiveImage | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target && target.tagName.toLowerCase() === "img") {
        const img = target as HTMLImageElement;
        if (img.src) {
          e.preventDefault();
          setActiveImage({
            src: img.src,
            alt: img.alt || img.title || "",
          });
        }
      }
    };

    container.addEventListener("click", handleClick);
    return () => {
      container.removeEventListener("click", handleClick);
    };
  }, []);

  // Handle Escape key & Scroll lock
  useEffect(() => {
    if (!activeImage) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveImage(null);
      }
    };

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeImage]);

  return (
    <>
      <div ref={containerRef} className="article-lightbox-wrapper">
        {children}
      </div>

      <AnimatePresence>
        {activeImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="article-lightbox-backdrop"
            onClick={() => setActiveImage(null)}
            role="dialog"
            aria-modal="true"
            aria-label="نمایش تصویر مقاله"
          >
            <button
              type="button"
              className="article-lightbox-close-btn"
              onClick={() => setActiveImage(null)}
              aria-label="بستن تصویر"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M18 6L6 18M6 6l12 12"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            <div
              className="article-lightbox-content"
              onClick={(e) => e.stopPropagation()}
            >
              <motion.img
                initial={{ scale: 0.92, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.92, opacity: 0 }}
                transition={{ type: "spring", stiffness: 350, damping: 25 }}
                src={activeImage.src}
                alt={activeImage.alt}
                className="article-lightbox-img"
              />

              {activeImage.alt && (
                <motion.p
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="article-lightbox-caption"
                >
                  {activeImage.alt}
                </motion.p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
