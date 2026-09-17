"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

type TooltipPosition = { bottom: number; center: number; top: number };
type Placement = { left: number; side: "bottom" | "top"; top: number };

type SelectionState = {
  position: TooltipPosition;
  text: string;
};

const ARTICLE_BODY_SELECTOR = "[data-article-body]";

function getSelectionState(): SelectionState | null {
  const selection = window.getSelection();
  const text = selection?.toString().trim();

  if (!selection || !text || selection.rangeCount === 0) return null;

  const articleBody = document.querySelector<HTMLElement>(ARTICLE_BODY_SELECTOR);
  const range = selection.getRangeAt(0);
  const anchor = range.commonAncestorContainer;

  if (!articleBody || !articleBody.contains(anchor)) return null;

  const rect = range.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return null;

  return {
    text,
    position: {
      bottom: rect.bottom,
      center: rect.left + rect.width / 2,
      top: rect.top,
    },
  };
}

export function QuoteShareTooltip() {
  const [selection, setSelection] = useState<SelectionState | null>(null);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle");
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [placement, setPlacement] = useState<Placement | null>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  const updateSelection = useCallback(() => {
    setSelection(getSelectionState());
    setCopyStatus("idle");
  }, []);

  useEffect(() => {
    document.addEventListener("selectionchange", updateSelection);
    window.addEventListener("resize", updateSelection);
    window.addEventListener("scroll", updateSelection, { passive: true });

    return () => {
      document.removeEventListener("selectionchange", updateSelection);
      window.removeEventListener("resize", updateSelection);
      window.removeEventListener("scroll", updateSelection);
    };
  }, [updateSelection]);

  useEffect(() => {
    const media = window.matchMedia("(pointer: coarse)");
    const updateShareCapability = () => setCanNativeShare(media.matches && typeof navigator.share === "function");

    updateShareCapability();
    media.addEventListener("change", updateShareCapability);
    return () => media.removeEventListener("change", updateShareCapability);
  }, []);

  useLayoutEffect(() => {
    if (!selection || !tooltipRef.current) {
      setPlacement(null);
      return;
    }

    const tooltipRect = tooltipRef.current.getBoundingClientRect();
    const edgePadding = 14;
    const showAbove = selection.position.top >= tooltipRect.height + edgePadding * 2;

    setPlacement({
      left: Math.min(
        Math.max(selection.position.center, tooltipRect.width / 2 + edgePadding),
        window.innerWidth - tooltipRect.width / 2 - edgePadding,
      ),
      side: showAbove ? "top" : "bottom",
      top: showAbove ? selection.position.top - edgePadding : selection.position.bottom + edgePadding,
    });
  }, [canNativeShare, selection]);

  async function copyQuote() {
    if (!selection) return;

    try {
      await navigator.clipboard.writeText(selection.text);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("failed");
    }
  }

  async function shareOrSearch() {
    if (!selection) return;

    if (canNativeShare) {
      try {
        await navigator.share({ text: selection.text, title: document.title, url: window.location.href });
      } catch {
        // The user can dismiss a native share sheet without this being an error.
      }
      return;
    }

    window.open(`https://www.google.com/search?q=${encodeURIComponent(`\"${selection.text}\"`)}`, "_blank", "noopener,noreferrer");
  }

  return (
    <AnimatePresence>
      {selection && (
        <div
          className={`quote-share-tooltip-anchor quote-share-tooltip-anchor--${placement?.side ?? "top"}`}
          style={{
            left: placement?.left ?? selection.position.center,
            top: placement?.top ?? selection.position.top,
            visibility: placement ? "visible" : "hidden",
          }}
        >
          <motion.div
            animate={{ opacity: 1, scale: 1, y: 0 }}
            aria-label="اشتراک‌گذاری نقل‌قول انتخاب‌شده"
            className="quote-share-tooltip"
            exit={{ opacity: 0, scale: 0.97, y: 5 }}
            initial={{ opacity: 0, scale: 0.97, y: 5 }}
            role="toolbar"
            ref={tooltipRef}
            transition={reduceMotion ? { duration: 0 } : { duration: 0.18, ease: "easeOut" }}
          >
            <button aria-label="کپی متن انتخاب‌شده" onClick={copyQuote} onPointerDown={(event) => event.preventDefault()} type="button">
              <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M9 8h10v12H9zM5 4h10v4M5 4v12h4" /></svg>
              <span>{copyStatus === "copied" ? "کپی شد" : copyStatus === "failed" ? "دوباره تلاش کنید" : "کپی متن"}</span>
            </button>
            <button aria-label={canNativeShare ? "اشتراک‌گذاری متن انتخاب‌شده" : "جست‌وجوی متن انتخاب‌شده در گوگل"} onClick={shareOrSearch} onPointerDown={(event) => event.preventDefault()} type="button">
              <svg aria-hidden="true" viewBox="0 0 24 24"><path d={canNativeShare ? "M12 16V4m0 0L8 8m4-4l4 4M5 12v7h14v-7" : "m20 20-4.35-4.35m1.35-5.15a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0z"} /></svg>
              <span>{canNativeShare ? "اشتراک‌گذاری" : "جست‌وجو در گوگل"}</span>
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
