"use client";

import { useEffect, useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "@/lib/theme-context";

/**
 * کلیدهای میانبر پنل مدیریت
 *
 * Alt+1 → داشبورد
 * Alt+2 → محتوا
 * Alt+3 → دسته‌بندی‌ها
 * Alt+4 → کلیدواژه‌ها
 * Alt+5 → کاربران
 * Alt+6 → دیدگاه‌ها
 * Alt+7 → منو
 * Alt+8 → تنظیمات
 * Alt+9 → امنیت
 * Alt+D → تغییر تم شب/روز
 * Ctrl/⌘+K → باز کردن Command Palette
 */

interface ShortcutDef {
  key: string;
  alt?: boolean;
  ctrl?: boolean;
  meta?: boolean;
  href?: string;
  action?: string;
  label: string;
}

const shortcuts: ShortcutDef[] = [
  { key: "1", alt: true, href: "/dashboard", label: "داشبورد" },
  { key: "2", alt: true, href: "/dashboard/contents", label: "مدیریت محتوا" },
  { key: "3", alt: true, href: "/dashboard/categories", label: "دسته‌بندی‌ها" },
  { key: "4", alt: true, href: "/dashboard/tags", label: "کلیدواژه‌ها" },
  { key: "5", alt: true, href: "/dashboard/users", label: "مدیریت کاربران" },
  { key: "6", alt: true, href: "/dashboard/comments", label: "دیدگاه‌ها" },
  { key: "7", alt: true, href: "/dashboard/menus", label: "مدیریت منو" },
  { key: "8", alt: true, href: "/dashboard/settings", label: "تنظیمات سایت" },
  { key: "9", alt: true, href: "/dashboard/security", label: "تنظیمات امنیتی" },
  { key: "d", alt: true, action: "toggle-theme", label: "تغییر تم" },
];

interface UseKeyboardShortcutsReturn {
  isCommandPaletteOpen: boolean;
  openCommandPalette: () => void;
  closeCommandPalette: () => void;
}

export default function useKeyboardShortcuts(): UseKeyboardShortcutsReturn {
  const router = useRouter();
  const { toggleTheme } = useTheme();
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  const openCommandPalette = useCallback(() => setIsCommandPaletteOpen(true), []);
  const closeCommandPalette = useCallback(() => setIsCommandPaletteOpen(false), []);

  const handler = useCallback(
    (e: KeyboardEvent) => {
      // اگر کاربر داخل input/textarea باشد و Command Palette باز نباشد
      const tag = (e.target as HTMLElement).tagName;
      const isInInput = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (e.target as HTMLElement).isContentEditable;

      // Ctrl/⌘ + K → باز کردن Command Palette (همیشه کار کند)
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
        return;
      }

      // اگر Command Palette باز است، فقط Escape کار کند
      if (isCommandPaletteOpen) {
        return;
      }

      // اگر کاربر داخل input باشد، میانبرهای دیگر اجرا نشوند
      if (isInInput) return;

      // فقط با Alt
      if (!e.altKey) return;

      const match = shortcuts.find((s) => s.key === e.key);
      if (!match) return;

      e.preventDefault();

      if (match.action === "toggle-theme") {
        toggleTheme();
        return;
      }

      if (match.href) {
        router.push(match.href);
      }
    },
    [router, toggleTheme, isCommandPaletteOpen]
  );

  useEffect(() => {
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [handler]);

  return {
    isCommandPaletteOpen,
    openCommandPalette,
    closeCommandPalette,
  };
}
