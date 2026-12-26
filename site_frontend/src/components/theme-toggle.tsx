"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <span className="theme-toggle" aria-hidden="true" />;
  }

  const isDark = resolvedTheme === "dark";

  return (
    <button
      aria-label={isDark ? "فعال‌سازی حالت روشن" : "فعال‌سازی حالت تیره"}
      className="button tertiary theme-toggle"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      type="button"
    >
      <span className="theme-toggle__sun" aria-hidden="true">☼</span>
      <span className="theme-toggle__moon" aria-hidden="true">☾</span>
    </button>
  );
}
