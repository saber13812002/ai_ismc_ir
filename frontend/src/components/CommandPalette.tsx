"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "@/lib/theme-context";
import { AnimatePresence, motion } from "motion/react";
import {
  Search,
  LayoutDashboard,
  FileText,
  FolderOpen,
  Tags,
  Users,
  Settings,
  Shield,
  MessageSquare,
  Menu,
  User,
  Sun,
  Moon,
  BookOpen,
  X,
} from "lucide-react";

interface CommandItem {
  id: string;
  label: string;
  labelEn: string;
  href?: string;
  action?: string;
  icon: any;
  shortcut?: string;
  section: string;
}

const commands: CommandItem[] = [
  // صفحات
  { id: "dashboard", label: "داشبورد", labelEn: "dashboard", href: "/dashboard", icon: LayoutDashboard, shortcut: "⌥1", section: "صفحات" },
  { id: "contents", label: "مدیریت محتوا", labelEn: "contents", href: "/dashboard/contents", icon: FileText, shortcut: "⌥2", section: "صفحات" },
  { id: "categories", label: "دسته‌بندی‌ها", labelEn: "categories", href: "/dashboard/categories", icon: FolderOpen, shortcut: "⌥3", section: "صفحات" },
  { id: "tags", label: "کلیدواژه‌ها", labelEn: "tags", href: "/dashboard/tags", icon: Tags, shortcut: "⌥4", section: "صفحات" },
  { id: "users", label: "مدیریت کاربران", labelEn: "users", href: "/dashboard/users", icon: Users, shortcut: "⌥5", section: "صفحات" },
  { id: "comments", label: "دیدگاه‌ها", labelEn: "comments", href: "/dashboard/comments", icon: MessageSquare, shortcut: "⌥6", section: "صفحات" },
  { id: "menus", label: "مدیریت منو", labelEn: "menus", href: "/dashboard/menus", icon: Menu, shortcut: "⌥7", section: "صفحات" },
  { id: "settings", label: "تنظیمات سایت", labelEn: "settings", href: "/dashboard/settings", icon: Settings, shortcut: "⌥8", section: "صفحات" },
  { id: "security", label: "تنظیمات امنیتی", labelEn: "security", href: "/dashboard/security", icon: Shield, shortcut: "⌥9", section: "صفحات" },
  { id: "profile", label: "پروفایل کاربری", labelEn: "profile", href: "/dashboard/profile", icon: User, section: "صفحات" },

  // اعمال
  { id: "new-content", label: "ساخت محتوای جدید", labelEn: "new content", href: "/dashboard/contents/new", icon: FileText, section: "اعمال" },
  { id: "toggle-theme", label: "تغییر تم شب/روز", labelEn: "toggle theme", action: "toggle-theme", icon: Sun, shortcut: "⌥D", section: "اعمال" },
  { id: "help", label: "نمایش راهنما", labelEn: "show help", action: "show-help", icon: BookOpen, section: "اعمال" },
];

const shortcutsHelp = [
  { keys: "⌥ + 1-9", description: "جابجایی بین صفحات" },
  { keys: "⌥ + D", description: "تغییر تم شب/روز" },
  { keys: "Ctrl/⌘ + K", description: "باز کردن این پالت" },
  { keys: "Esc", description: "بستن پنجره" },
];

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const { toggleTheme } = useTheme();
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [showHelp, setShowHelp] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // فیلتر کردن دستورات
  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) return commands;

    return commands.filter(
      (cmd) =>
        cmd.label.includes(q) ||
        cmd.labelEn.toLowerCase().includes(q) ||
        cmd.section.includes(q)
    );
  }, [query]);

  // ریست انتخاب هنگام تغییر query
  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  // فوکوس روی input
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setQuery("");
      setShowHelp(false);
    }
  }, [isOpen]);

  // اجرای دستور
  const executeCommand = (cmd: CommandItem) => {
    if (cmd.action === "toggle-theme") {
      toggleTheme();
      onClose();
      return;
    }

    if (cmd.action === "show-help") {
      setShowHelp(true);
      return;
    }

    if (cmd.href) {
      router.push(cmd.href);
      onClose();
    }
  };

  // مدیریت کلیدها
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((i) => (i + 1) % filtered.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((i) => (i - 1 + filtered.length) % filtered.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (filtered[selectedIndex]) {
        executeCommand(filtered[selectedIndex]);
      }
    } else if (e.key === "Escape") {
      if (showHelp) {
        setShowHelp(false);
      } else {
        onClose();
      }
    }
  };

  // گروه‌بندی بر اساس بخش
  const grouped = useMemo(() => {
    const groups: Record<string, CommandItem[]> = {};
    filtered.forEach((cmd) => {
      if (!groups[cmd.section]) groups[cmd.section] = [];
      groups[cmd.section].push(cmd);
    });
    return groups;
  }, [filtered]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[300] bg-black/50 flex items-start justify-center pt-[15vh]"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, y: -20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.95 }}
          transition={{ type: "spring", stiffness: 400, damping: 30 }}
          className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-gray-200 dark:border-gray-700"
          onClick={(e) => e.stopPropagation()}
        >
          {showHelp ? (
            // صفحه راهنما
            <div className="p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
                  <BookOpen className="w-5 h-5" />
                  راهنمای کلیدهای میانبر
                </h3>
                <button
                  onClick={() => setShowHelp(false)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-2">
                {shortcutsHelp.map((item, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg"
                  >
                    <span className="text-sm text-gray-700 dark:text-gray-300">
                      {item.description}
                    </span>
                    <kbd className="px-2 py-1 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded text-xs font-mono text-gray-600 dark:text-gray-300">
                      {item.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            // Command Palette اصلی
            <>
              {/* فیلد جستجو */}
              <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100 dark:border-gray-800">
                <Search className="w-5 h-5 text-gray-400" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="جستجو... (فارسی یا English)"
                  className="flex-1 bg-transparent outline-none text-sm text-gray-800 dark:text-gray-100 placeholder-gray-400"
                  dir="auto"
                />
                <kbd className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded text-[10px] text-gray-400">
                  ESC
                </kbd>
              </div>

              {/* لیست نتایج */}
              <div className="max-h-80 overflow-y-auto p-2">
                {Object.entries(grouped).length === 0 ? (
                  <div className="text-center py-8 text-gray-400 text-sm">
                    نتیجه‌ای یافت نشد
                  </div>
                ) : (
                  Object.entries(grouped).map(([section, items]) => (
                    <div key={section} className="mb-2">
                      <p className="px-3 py-1 text-xs font-medium text-gray-400 dark:text-gray-500">
                        {section}
                      </p>
                      {items.map((cmd) => {
                        const idx = filtered.indexOf(cmd);
                        const Icon = cmd.icon;
                        return (
                          <button
                            key={cmd.id}
                            onClick={() => executeCommand(cmd)}
                            onMouseEnter={() => setSelectedIndex(idx)}
                            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                              idx === selectedIndex
                                ? "bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300"
                                : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                            }`}
                          >
                            <Icon className="w-4 h-4 shrink-0" />
                            <span className="flex-1 text-right">{cmd.label}</span>
                            {cmd.shortcut && (
                              <kbd className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded text-[10px] text-gray-400 font-mono">
                                {cmd.shortcut}
                              </kbd>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ))
                )}
              </div>

              {/* فوتر */}
              <div className="px-4 py-2 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs text-gray-400">
                <span>برای جستجو فارسی یا انگلیسی تایپ کنید</span>
                <div className="flex items-center gap-2">
                  <span>↑↓ جابجایی</span>
                  <span>↵ انتخاب</span>
                </div>
              </div>
            </>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
