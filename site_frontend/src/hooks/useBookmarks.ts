"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { Article } from "@/lib/site-types";

const STORAGE_KEY = "shahrbano:bookmarks";
const CHANGE_EVENT = "shahrbano:bookmarks-change";
type BookmarkRecord = { article: Article; savedAt: string };
const EMPTY_BOOKMARKS: BookmarkRecord[] = [];
let cachedRawValue: string | null = null;
let cachedBookmarks: BookmarkRecord[] = EMPTY_BOOKMARKS;

function readBookmarks(): BookmarkRecord[] {
  if (typeof window === "undefined") return EMPTY_BOOKMARKS;
  try {
    const rawValue = window.localStorage.getItem(STORAGE_KEY) ?? "[]";
    if (rawValue === cachedRawValue) return cachedBookmarks;

    const saved = JSON.parse(rawValue) as unknown;
    cachedRawValue = rawValue;
    cachedBookmarks = Array.isArray(saved)
      ? saved.filter((item): item is BookmarkRecord => typeof item === "object" && item !== null && "article" in item && typeof item.article === "object" && item.article !== null && "slug" in item.article && typeof item.article.slug === "string")
      : EMPTY_BOOKMARKS;
    return cachedBookmarks;
  } catch {
    cachedRawValue = null;
    cachedBookmarks = EMPTY_BOOKMARKS;
    return cachedBookmarks;
  }
}

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => { if (event.key === STORAGE_KEY) onChange(); };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => { window.removeEventListener(CHANGE_EVENT, onChange); window.removeEventListener("storage", onStorage); };
}

function persist(records: BookmarkRecord[]) {
  const rawValue = JSON.stringify(records);
  cachedRawValue = rawValue;
  cachedBookmarks = records;
  window.localStorage.setItem(STORAGE_KEY, rawValue);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function useBookmarks() {
  const records = useSyncExternalStore(subscribe, readBookmarks, () => EMPTY_BOOKMARKS);
  const bookmarks = useMemo(() => records.map((record) => record.article), [records]);
  const slugs = useMemo(() => new Set(bookmarks.map((article) => article.slug)), [bookmarks]);
  const toggle = useCallback((article: Article) => {
    const current = readBookmarks();
    persist(current.some((record) => record.article.slug === article.slug) ? current.filter((record) => record.article.slug !== article.slug) : [{ article, savedAt: new Date().toISOString() }, ...current]);
  }, []);
  const add = useCallback((article: Article) => {
    const current = readBookmarks();
    if (!current.some((record) => record.article.slug === article.slug)) persist([{ article, savedAt: new Date().toISOString() }, ...current]);
  }, []);
  const remove = useCallback((slug: string) => persist(readBookmarks().filter((record) => record.article.slug !== slug)), []);
  return { add, bookmarks, isBookmarked: (slug: string) => slugs.has(slug), remove, toggle };
}
