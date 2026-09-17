"use client";

import { useState } from "react";
import { Keyboard } from "lucide-react";

export function KeyboardShortcutsHint() {
  const [isOpen, setIsOpen] = useState(false);

  const shortcuts = [
    { keys: "Ctrl+Shift+1", description: "داشبورد" },
    { keys: "Ctrl+Shift+2", description: "پست‌ها" },
    { keys: "Ctrl+Shift+3", description: "کاربران" },
    { keys: "Ctrl+Shift+4", description: "تنظیمات" },
    { keys: "Ctrl+Shift+D", description: "تغییر تم" },
  ];

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-lg ring-1 ring-black/5 transition-all hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-200 dark:ring-white/10 dark:hover:bg-gray-700"
        aria-label="راهنمای کلیدهای میانبر"
      >
        <Keyboard className="h-4 w-4" />
        <span>میانبرها</span>
      </button>

      {isOpen && (
        <div className="absolute bottom-14 right-0 w-64 rounded-lg bg-white p-4 shadow-lg ring-1 ring-black/5 dark:bg-gray-800 dark:ring-white/10">
          <h4 className="mb-3 text-sm font-semibold text-gray-900 dark:text-white">
            کلیدهای میانبر
          </h4>
          <ul className="space-y-2">
            {shortcuts.map(({ keys, description }) => (
              <li
                key={keys}
                className="flex items-center justify-between text-sm"
              >
                <span className="text-gray-600 dark:text-gray-400">
                  {description}
                </span>
                <kbd className="rounded bg-gray-100 px-2 py-0.5 font-mono text-xs text-gray-700 dark:bg-gray-700 dark:text-gray-300">
                  {keys}
                </kbd>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
