"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo } from "react";
import type { MenuItem } from "@/lib/site-types";

type MobileBottomNavProps = {
  menus: MenuItem[];
};

/**
 * Mobile Bottom Navigation Bar (Instagram-style)
 * Fixed at bottom on mobile devices (< md: 768px breakpoint)
 * Provides quick access to 3 main navigation items
 */
export function MobileBottomNav({ menus }: MobileBottomNavProps) {
  const pathname = usePathname();

  // Normalize path for comparison
  const normalizePath = (value: string) => {
    let path = value;
    if (/^https?:\/\//i.test(path)) {
      try {
        path = new URL(path).pathname;
      } catch {
        path = "/";
      }
    }
    if (path.length > 1) path = path.replace(/\/+$/, "");
    return path === "" ? "/" : path;
  };

  // Check if current path matches menu item
  const isMenuActive = (url: string) => {
    const target = normalizePath(url);
    const current = normalizePath(pathname);
    if (target === "/") return current === "/";
    return current === target || current.startsWith(`${target}/`);
  };

  // Get main navigation items (first 3 non-external items)
  const navItems = useMemo(() => {
    return menus
      .filter((item) => item.type !== "external")
      .slice(0, 3)
      .map((item) => {
        const active = isMenuActive(item.url);
        
        // Determine icon based on menu title or URL
        let icon = "📄"; // default
        if (item.url === "/" || item.title.includes("اصلی")) {
          icon = "🏠";
        } else if (item.url.includes("article") || item.title.includes("مقاله")) {
          icon = "📝";
        } else if (item.url.includes("service") || item.title.includes("خدمات")) {
          icon = "⚙️";
        }

        return {
          id: item.id,
          title: item.title,
          url: item.url,
          icon,
          active,
        };
      });
  }, [menus, pathname]);

  // Don't render if no menus or on desktop
  if (navItems.length === 0) {
    return null;
  }

  return (
    <nav
      className="mobile-bottom-nav"
      role="navigation"
      aria-label="ناوبری سریع موبایل"
    >
      <div className="mobile-bottom-nav__container">
        {navItems.map((item) => (
          <Link
            key={item.id}
            href={item.url}
            className={`mobile-bottom-nav__item ${item.active ? "is-active" : ""}`}
            aria-current={item.active ? "page" : undefined}
          >
            <span className="mobile-bottom-nav__icon" aria-hidden="true">
              {item.icon}
            </span>
            <span className="mobile-bottom-nav__label">{item.title}</span>
          </Link>
        ))}
      </div>
      <div className="mobile-bottom-nav__safe-area" />
    </nav>
  );
}