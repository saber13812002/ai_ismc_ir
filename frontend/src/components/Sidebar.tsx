"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme-context";
import {
  LayoutDashboard,
  FileText,
  FolderOpen,
  Tags,
  Users,
  Settings,
  Shield,
  MessageSquare,
  Menu,
  Sun,
  Moon,
  LogOut,
  User,
  Search,
  ExternalLink,
  Briefcase,
  Layout,
  Trash2,
  Brain,
  Lightbulb,
  Mail,
  BarChart3,
  type LucideIcon,
} from "lucide-react";

const navItems: { href: string; label: string; icon: LucideIcon; roles: string[]; shortcut: string }[] = [
  { href: "/dashboard", label: "داشبورد", icon: LayoutDashboard, roles: ["مدیر", "ویراستار", "نویسنده"], shortcut: "Alt+1" },
  { href: "/dashboard/contents", label: "مدیریت محتوا", icon: FileText, roles: ["مدیر", "ویراستار", "نویسنده"], shortcut: "Alt+2" },
  { href: "/dashboard/categories", label: "دسته‌بندی‌ها", icon: FolderOpen, roles: ["مدیر", "ویراستار"], shortcut: "Alt+3" },
  { href: "/dashboard/tags", label: "کلیدواژه‌ها", icon: Tags, roles: ["مدیر", "ویراستار"], shortcut: "Alt+4" },
  { href: "/dashboard/services", label: "خدمات", icon: Briefcase, roles: ["مدیر"], shortcut: "" },
  { href: "/dashboard/service-sections", label: "بخش‌های سرویس", icon: Layout, roles: ["مدیر"], shortcut: "" },
  { href: "/dashboard/users", label: "مدیریت کاربران", icon: Users, roles: ["مدیر"], shortcut: "Alt+5" },
  { href: "/dashboard/comments", label: "دیدگاه‌ها", icon: MessageSquare, roles: ["مدیر", "ویراستار"], shortcut: "Alt+6" },
  { href: "/dashboard/menus", label: "مدیریت منو", icon: Menu, roles: ["مدیر"], shortcut: "Alt+7" },
  { href: "/dashboard/settings", label: "تنظیمات سایت", icon: Settings, roles: ["مدیر"], shortcut: "Alt+8" },
  { href: "/dashboard/security", label: "تنظیمات امنیتی", icon: Shield, roles: ["مدیر"], shortcut: "Alt+9" },
  { href: "/dashboard/ai-settings", label: "تنظیمات هوش مصنوعی", icon: Brain, roles: ["مدیر"], shortcut: "" },
  { href: "/dashboard/content-suggestions", label: "پیشنهادهای محتوا", icon: Lightbulb, roles: ["مدیر", "ویراستار"], shortcut: "" },
  { href: "/dashboard/newsletter", label: "خبرنامه", icon: Mail, roles: ["مدیر"], shortcut: "" },
  { href: "/dashboard/article-reactions", label: "آمار واکنش‌ها", icon: BarChart3, roles: ["مدیر"], shortcut: "" },
  { href: "/dashboard/recycle-bin", label: "سطل بازیافت", icon: Trash2, roles: ["مدیر", "ویراستار"], shortcut: "" },
  { href: "/dashboard/profile", label: "پروفایل", icon: User, roles: ["مدیر", "ویراستار", "نویسنده"], shortcut: "" },
];

interface SidebarProps {
  onOpenCommandPalette?: () => void;
}

export default function Sidebar({ onOpenCommandPalette }: SidebarProps) {
  const pathname = usePathname();
  const { user, hasRole, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const visibleItems = navItems.filter((item) => hasRole(item.roles));

  return (
    <aside className="w-20 md:w-64 bg-white dark:bg-gray-900 border-l border-gray-200 dark:border-gray-800 flex flex-col h-screen sticky top-0 shrink-0">
      <div className="p-6 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
        <div className="hidden md:block">
          <h1 className="text-lg font-bold text-gray-800 dark:text-gray-100">سامانه محتوا</h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">پنل مدیریت</p>
        </div>
        <div className="flex items-center gap-2">
          {/* دکمه جستجو / Command Palette */}
          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label="جستجو"
            title="جستجو (Ctrl/⌘ + K)"
            className="w-9 h-9 rounded-lg border border-gray-200 dark:border-gray-700 flex items-center justify-center hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-gray-500 dark:text-gray-400"
          >
            <Search className="w-4 h-4" />
          </button>
          {/* دکمه حالت شب/روز */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="تغییر حالت شب و روز"
            title={`${theme === "dark" ? "حالت روز" : "حالت شب"} (Alt+D)`}
            className="w-9 h-9 rounded-lg border border-gray-200 dark:border-gray-700 flex items-center justify-center hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {/* View Site Link - at top */}
        <a
          href={process.env.NEXT_PUBLIC_SITE_URL || 'https://ai.ismc.ir'}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors mb-2"
          title="مشاهده سایت"
        >
          <ExternalLink className="w-5 h-5 shrink-0" />
          <span className="hidden md:inline">مشاهده سایت</span>
        </a>
        
        {visibleItems.map((item) => {
          // داشبورد فقط در صفحه اصلی خودش فعال باشد، نه زیرصفحه‌ها
          const isActive =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              title={`${item.label} (${item.shortcut})`}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition-colors group ${
                isActive
                  ? "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 font-medium"
                  : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
              }`}
            >
              <item.icon className="w-5 h-5 shrink-0" />
              <span className="hidden md:inline flex-1">{item.label}</span>
              <span className="hidden md:inline text-[10px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity font-mono">
                {item.shortcut.replace('Alt+', '⌥')}
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-gray-200 dark:border-gray-800">
        <div className="flex items-center gap-3 mb-3 px-2">
          <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center text-blue-600 dark:text-blue-300 font-medium shrink-0">
            {user?.name?.charAt(0) || "؟"}
          </div>
          <div className="hidden md:block flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-800 dark:text-gray-100 truncate">{user?.name}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
              {user?.roles?.join("، ")}
            </p>
          </div>
        </div>
        <button
          onClick={logout}
          className="w-full px-2 md:px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
        >
          <span className="hidden md:inline">خروج از سیستم</span>
          <span className="md:hidden flex justify-center"><LogOut className="w-4 h-4" /></span>
        </button>
      </div>
    </aside>
  );
}
