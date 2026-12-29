"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth } from "@/components/auth-provider";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import type { Category, MenuItem, SiteSettings } from "@/lib/site-types";
import { resolveSiteName } from "@/lib/site-brand";

type SiteShellProps = {
  children: React.ReactNode;
  categories: Category[];
  menus: MenuItem[];
  settings: SiteSettings | null;
};

export function SiteShell({ children, categories, menus, settings }: SiteShellProps) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const { user, isLoading, logout } = useAuth();
  const loginHref = `/login?returnUrl=${encodeURIComponent(pathname)}`;
  const userInitial = user?.name?.trim().charAt(0) || "؟";
  const siteName = resolveSiteName(settings);
  const logo = settings?.logo;
  const footerText = settings?.footer_text || `© ${new Date().getFullYear()} ${siteName}. تمامی حقوق محفوظ است.`;
  const quickLinks = menus.filter((item) => item.type !== "external").slice(0, 3);

  // Fallback required links for desktop nav (used when API menus are empty)
  const desktopNavItems = useMemo(() => {
    if (menus.length > 0) return menus;
    return [
      { id: 0, title: "صفحه اصلی", url: "/", type: "internal" as const },
      { id: 1, title: "خدمات", url: "/services", type: "internal" as const },
      { id: 2, title: "مقالات", url: "/articles", type: "internal" as const },
    ];
  }, [menus]);
  const customCss = settings?.custom_css ?? "";
  const hasCustomCss = customCss.trim() !== "";
  const customStyleElement = useMemo(
    () => (hasCustomCss ? <style dangerouslySetInnerHTML={{ __html: customCss }} /> : null),
    [hasCustomCss, customCss],
  );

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

  const isMenuActive = (url: string) => {
    const target = normalizePath(url);
    const current = normalizePath(pathname);
    if (target === "/") return current === "/";
    return current === target || current.startsWith(`${target}/`);
  };

  // Build deduplicated quick links for footer
  const footerQuickLinks = useMemo(() => {
    const requiredLinks = [
      { title: "صفحه اصلی", url: "/" },
      { title: "مقالات", url: "/articles" },
      { title: "خدمات", url: "/services" },
    ];
    
    const seen = new Set<string>();
    const result: Array<{ title: string; url: string; id?: number }> = [];
    
    // Add required links first
    requiredLinks.forEach((link) => {
      const normalized = normalizePath(link.url);
      if (!seen.has(normalized)) {
        seen.add(normalized);
        result.push(link);
      }
    });
    
    // Add unique links from quickLinks
    quickLinks.forEach((item) => {
      const normalized = normalizePath(item.url);
      if (!seen.has(normalized) && item.type !== "external") {
        seen.add(normalized);
        result.push({ title: item.title, url: item.url, id: item.id });
      }
    });
    
    return result;
  }, [quickLinks]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => event.key === "Escape" && setIsOpen(false);
    const onPointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, []);

  return (
    <div className="site-frame">
      {customStyleElement}
      <MobileBottomNav menus={menus} />
      <header className="site-header" ref={menuRef}>
        <div className="shell-container site-header__inner">
          <Link className="site-brand" href="/" onClick={() => setIsOpen(false)}>
            {logo ? (
              <img src={logo} alt={siteName} className="h-8 w-auto object-contain rounded-md" />
            ) : (
              <span className="site-brand__mark" aria-hidden="true"><span>{siteName.charAt(0)}</span></span>
            )}
            <span>{siteName}</span>
          </Link>
          <nav className="site-nav site-nav--desktop" aria-label="ناوبری اصلی">
            {desktopNavItems.map((item) => {
              const active = isMenuActive(item.url);
              return (
                <Link href={item.url} key={item.id} className={active ? "is-active" : undefined} aria-current={active ? "page" : undefined}>
                  {item.title}
                </Link>
              );
            })}
          </nav>
          <div className="site-header__actions">
            <form action="/search" className="site-search" role="search">
              <label className="sr-only" htmlFor="site-search">جست‌وجو در مطالب</label>
              <input className="input" id="site-search" name="q" placeholder="جست‌وجو…" type="search" />
              <button className="button secondary" type="submit">جست‌وجو</button>
            </form>
            <Link href="/bookmarks" aria-label="مطالب نشان‌شده" className="button tertiary theme-toggle" title="مطالب نشان‌شده">
              <svg fill="none" height="18" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="18">
                <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />
              </svg>
            </Link>
            {!isLoading && !user && (
              <Link href={loginHref} className="button" title="ورود به حساب کاربری">
                ورود
              </Link>
            )}
            {!isLoading && user && (
              <div className="site-header__user flex items-center gap-2" title={user.name}>
                {user.avatar ? (
                  <Image
                    src={user.avatar}
                    alt={user.name}
                    width={28}
                    height={28}
                    unoptimized
                    className="h-7 w-7 rounded-full object-cover"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary"
                  >
                    {userInitial}
                  </span>
                )}
                <span className="hidden max-w-[10rem] truncate text-sm sm:block">{user.name}</span>
                <button
                  type="button"
                  onClick={logout}
                  className="button tertiary text-xs"
                  title="خروج از حساب کاربری"
                >
                  خروج
                </button>
              </div>
            )}
            <ThemeToggle />
            <button aria-controls="mobile-navigation" aria-expanded={isOpen} aria-label={isOpen ? "بستن منو" : "باز کردن منو"} className="button tertiary mobile-menu-toggle" onClick={() => setIsOpen((open) => !open)} type="button">
              {isOpen ? "بستن" : "منو"}
            </button>
          </div>
        </div>
        <nav className={`site-nav site-nav--mobile ${isOpen ? "is-open" : ""}`} id="mobile-navigation" aria-label="ناوبری موبایل">
          {menus.map((item) => {
            const active = isMenuActive(item.url);
            return (
              <Link href={item.url} key={item.id} className={active ? "is-active" : undefined} aria-current={active ? "page" : undefined} onClick={() => setIsOpen(false)}>
                {item.title}
              </Link>
            );
          })}
          <Link href="/bookmarks" onClick={() => setIsOpen(false)}>🔖 نشان‌شده‌ها</Link>
          {!isLoading && !user && (
            <Link href={loginHref} onClick={() => setIsOpen(false)} className="button">
              ورود
            </Link>
          )}
          {!isLoading && user && (
            <div className="site-nav__user flex items-center gap-2 px-3 py-1">
              {user.avatar ? (
                <Image
                  src={user.avatar}
                  alt={user.name}
                  width={36}
                  height={36}
                  unoptimized
                  className="h-9 w-9 rounded-full object-cover"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-base font-bold text-primary"
                >
                  {userInitial}
                </span>
              )}
              <span className="flex-1 truncate text-sm">{user.name}</span>
              <button
                type="button"
                onClick={() => {
                  logout();
                  setIsOpen(false);
                }}
                className="button tertiary text-xs"
              >
                خروج
              </button>
            </div>
          )}
        </nav>
      </header>

      <main>{children}</main>

      <footer className="site-footer">
        <div className="shell-container site-footer__grid">
          <section><h2>{siteName}</h2><p>{settings?.description || "رسانه‌ای برای روایت‌های دقیق، الهام‌بخش و معاصر."}</p></section>
          <section><h2>موضوعات</h2><nav aria-label="دسته‌بندی‌ها">{categories.slice(0, 4).map((category) => <Link href={`/categories/${category.slug}`} key={category.id}>{category.name}</Link>)}</nav></section>
          <section><h2>دسترسی سریع</h2><nav aria-label="پیوندهای کاربردی">{footerQuickLinks.map((item) => <Link href={item.url} key={item.id || item.url}>{item.title}</Link>)}</nav></section>
        </div>
        <div className="shell-container site-footer__bottom flex flex-wrap items-center justify-between gap-2">
          <span>{footerText}</span>
          {!isLoading && !user && (
            <Link href={loginHref} className="text-sm underline-offset-4 hover:underline">
              ورود
            </Link>
          )}
          {!isLoading && user && (
            <span className="text-sm">
              وارد شده با نام {user.name} ·{" "}
              <button type="button" onClick={logout} className="underline-offset-4 hover:underline">
                خروج
              </button>
            </span>
          )}
        </div>
      </footer>
    </div>
  );
}
