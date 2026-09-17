"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import CommandPalette from "@/components/CommandPalette";
import { useAuth } from "@/lib/auth-context";
import useKeyboardShortcuts from "@/hooks/useKeyboardShortcuts";

function DashboardGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const { isCommandPaletteOpen, openCommandPalette, closeCommandPalette } = useKeyboardShortcuts();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-400 dark:text-gray-500">در حال بارگذاری...</div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="flex min-h-screen" dir="rtl">
      <Sidebar onOpenCommandPalette={openCommandPalette} />
      <main className="flex-1 min-w-0 overflow-x-hidden p-4 sm:p-6 lg:p-8 bg-gray-50 dark:bg-gray-950">
        {children}
      </main>
      <CommandPalette isOpen={isCommandPaletteOpen} onClose={closeCommandPalette} />
    </div>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardGuard>{children}</DashboardGuard>;
}
