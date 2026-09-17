"use client";

import { useEffect, useSyncExternalStore } from "react";

const STORAGE_KEY = "shahrbano:reader-text-size";
const CHANGE_EVENT = "shahrbano:reader-text-size-change";
const sizes = ["small", "medium", "large"] as const;
type ReaderSize = (typeof sizes)[number];

function readSize(): ReaderSize {
  if (typeof window === "undefined") return "medium";
  const saved = window.localStorage.getItem(STORAGE_KEY);
  return sizes.includes(saved as ReaderSize) ? (saved as ReaderSize) : "medium";
}

function subscribe(onStoreChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onStoreChange);
  return () => window.removeEventListener(CHANGE_EVENT, onStoreChange);
}

function applySize(size: ReaderSize) {
  const articleBody = document.querySelector<HTMLElement>("[data-article-body]");
  if (!articleBody) return;

  articleBody.classList.remove(...sizes.map((item) => `reader-text-size--${item}`));
  articleBody.classList.add(`reader-text-size--${size}`);
}

export function TextSizeControl() {
  const size = useSyncExternalStore<ReaderSize>(
    subscribe,
    readSize,
    (): ReaderSize => "medium",
  );
  const currentIndex = sizes.indexOf(size);

  useEffect(() => applySize(size), [size]);

  function changeSize(nextIndex: number) {
    const nextSize = sizes[nextIndex];
    if (!nextSize) return;

    window.localStorage.setItem(STORAGE_KEY, nextSize);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }

  return (
    <div className="text-size-control" aria-label="اندازهٔ متن مقاله">
      <span className="text-size-control__label">اندازهٔ متن</span>
      <div className="text-size-control__actions">
        <button aria-label="کوچک‌تر کردن متن" disabled={currentIndex === 0} onClick={() => changeSize(currentIndex - 1)} type="button">A−</button>
        <button aria-label="بزرگ‌تر کردن متن" disabled={currentIndex === sizes.length - 1} onClick={() => changeSize(currentIndex + 1)} type="button">A+</button>
      </div>
      <span aria-live="polite" className="sr-only">اندازهٔ متن: {size === "small" ? "کوچک" : size === "large" ? "بزرگ" : "استاندارد"}</span>
    </div>
  );
}
