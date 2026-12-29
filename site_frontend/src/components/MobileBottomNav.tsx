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

  // Get main navigation items - ensure we show Home, Articles, Services
  const navItems = useMemo(() => {
    const nonExternalMenus = menus.filter((item) => item.type !== "external");
    
    // Find specific menu items by URL patterns
    const homeMenu = nonExternalMenus.find((item) => item.url === "/" || item.url === "");
    const articlesMenu = nonExternalMenus.find((item) =>
      item.url.includes("article") || item.title.includes("مقاله")
    );
    const servicesMenu = nonExternalMenus.find((item) =>
      item.url.includes("service") || item.title.includes("خدمات")
    );
    
    // Build array with priority: Home, Articles, Services
    const items = [];
    
    if (homeMenu) {
      items.push({
        id: homeMenu.id,
        title: homeMenu.title,
        url: homeMenu.url || "/",
        icon: "🏠",
        active: isMenuActive(homeMenu.url || "/"),
      });
    } else {
      // Fallback for Home if not in menus
      items.push({
        id: -1,
        title: "صفحه اصلی",
        url: "/",
        icon: "🏠",
        active: isMenuActive("/"),
      });
    }
    
    if (articlesMenu) {
      items.push({
        id: articlesMenu.id,
        title: articlesMenu.title,
        url: articlesMenu.url,
        icon: "📝",
        active: isMenuActive(articlesMenu.url),
      });
    } else {
      // Fallback for Articles if not in menus
      items.push({
        id: -2,
        title: "مقالات",
        url: "/articles",
        icon: "📝",
        active: isMenuActive("/articles"),
      });
    }
    
    if (servicesMenu) {
      items.push({
        id: servicesMenu.id,
        title: servicesMenu.title,
        url: servicesMenu.url,
        icon: "⚙️",
        active: isMenuActive(servicesMenu.url),
      });
    } else {
      // Fallback for Services if not in menus - ALWAYS ADD THIS
      items.push({
        id: -3,
        title: "خدمات",
        url: "/services",
        icon: "⚙️",
        active: isMenuActive("/services"),
      });
    }
    
    // If we still have no items (shouldn't happen with fallbacks), return empty
    if (items.length === 0) {
      return [];
    }
    
    return items;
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