"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import api from "@/lib/api";

interface Tag {
  id: number;
  name: string;
  slug?: string;
}

interface TagInputProps {
  selected: number[];
  onChange: (ids: number[]) => void;
}

export default function TagInput({ selected, onChange }: TagInputProps) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedTags, setSelectedTags] = useState<Tag[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  // لود تگ‌های انتخاب شده
  useEffect(() => {
    if (selected.length > 0) {
      api
        .get("/tags", { params: { per_page: 200 } })
        .then((res) => {
          const all = res.data.data ?? [];
          setSelectedTags(all.filter((t: Tag) => selected.includes(t.id)));
        })
        .catch(() => {});
    } else {
      setSelectedTags([]);
    }
  }, [selected]);

  // جستجوی AJAX با debounce
  const searchTags = useCallback((q: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (q.trim().length < 1) {
      setSuggestions([]);
      setShowDropdown(false);
      return;
    }

    debounceRef.current = setTimeout(() => {
      setLoading(true);
      api
        .get("/tags", { params: { search: q, per_page: 20 } })
        .then((res) => {
          setSuggestions(res.data.data ?? []);
          setShowDropdown(true);
        })
        .catch(() => setSuggestions([]))
        .finally(() => setLoading(false));
    }, 300);
  }, []);

  useEffect(() => {
    searchTags(query);
  }, [query, searchTags]);

  // بستن dropdown با کلیک بیرون
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const selectTag = (tag: Tag) => {
    if (!selected.includes(tag.id)) {
      onChange([...selected, tag.id]);
      setSelectedTags((prev) => [...prev, tag]);
    }
    setQuery("");
    setSuggestions([]);
    setShowDropdown(false);
    inputRef.current?.focus();
  };

  const removeTag = (tagId: number) => {
    onChange(selected.filter((id) => id !== tagId));
    setSelectedTags((prev) => prev.filter((t) => t.id !== tagId));
  };

  const createAndSelect = async () => {
    const name = query.trim();
    if (!name) return;

    setLoading(true);
    try {
      const res = await api.post("/tags", { name });
      const newTag = res.data.data ?? res.data;
      onChange([...selected, newTag.id]);
      setSelectedTags((prev) => [...prev, newTag]);
      setQuery("");
      setSuggestions([]);
      setShowDropdown(false);
    } catch {
      // خطا نادیده گرفته میشه
    } finally {
      setLoading(false);
    }
  };

  const filteredSuggestions = suggestions.filter(
    (s) => !selected.includes(s.id)
  );

  return (
    <div ref={wrapperRef} className="relative">
      {/* تگ‌های انتخاب شده */}
      <div className="flex flex-wrap gap-2 p-3 border border-gray-300 rounded-lg min-h-[48px] dark:border-gray-600 dark:bg-gray-800">
        {selectedTags.map((tag) => (
          <span
            key={tag.id}
            className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs dark:bg-blue-900/30 dark:text-blue-300"
          >
            #{tag.name}
            <button
              type="button"
              onClick={() => removeTag(tag.id)}
              className="mr-0.5 hover:text-blue-900 dark:hover:text-blue-100"
            >
              ✕
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => query.trim() && setShowDropdown(true)}
          placeholder={selectedTags.length === 0 ? "جستجو یا ساخت کلیدواژه..." : "افزودن..."}
          className="flex-1 min-w-[120px] bg-transparent outline-none text-sm dark:text-gray-200 dark:placeholder-gray-500"
        />
      </div>

      {/* dropdown پیشنهادات */}
      {showDropdown && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto dark:bg-gray-800 dark:border-gray-600">
          {loading && (
            <div className="px-4 py-2 text-xs text-gray-400">در حال جستجو...</div>
          )}
          {!loading && filteredSuggestions.length === 0 && query.trim() && (
            <button
              type="button"
              onClick={createAndSelect}
              className="w-full px-4 py-2 text-right text-sm text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/20 flex items-center gap-2"
            >
              <span className="text-lg">+</span>
              ساخت «{query.trim()}»
            </button>
          )}
          {!loading &&
            filteredSuggestions.map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={() => selectTag(tag)}
                className="w-full px-4 py-2 text-right text-sm hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                #{tag.name}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
