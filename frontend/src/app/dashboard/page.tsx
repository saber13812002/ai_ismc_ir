"use client";

import { useState, useEffect } from "react";
import { motion } from "motion/react";
import api from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { toJalali } from "@/lib/jalali";
import AnimatedNumber from "@/components/animate-ui/AnimatedNumber";
import SecuritySettings from "@/components/SecuritySettings";
import {
  FileText,
  CheckCircle2,
  Clock,
  FolderOpen,
  Tags,
  Users,
  type LucideIcon,
} from "lucide-react";

interface Stats {
  contents: number;
  published: number;
  pending: number;
  categories: number;
  tags: number;
  users: number;
}

interface RecentContent {
  id: number;
  title: string;
  status: string;
  created_at: string;
}

const statusConfig: Record<string, { label: string; class: string }> = {
  "پیش‌نویس": { label: "پیش‌نویس", class: "bg-gray-100 text-gray-600" },
  "در انتظار بررسی": { label: "در انتظار بررسی", class: "bg-yellow-100 text-yellow-700" },
  "منتشر شده": { label: "منتشر شده", class: "bg-green-100 text-green-700" },
  "رد شده": { label: "رد شده", class: "bg-red-100 text-red-700" },
};

export default function DashboardPage() {
  const { user, hasRole } = useAuth();
  const [stats, setStats] = useState<Stats>({
    contents: 0,
    published: 0,
    pending: 0,
    categories: 0,
    tags: 0,
    users: 0,
  });
  const [recent, setRecent] = useState<RecentContent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get("/contents", { params: { per_page: 5 } }),
      api.get("/categories", { params: { per_page: 1 } }),
      api.get("/tags", { params: { per_page: 1 } }),
      hasRole("مدیر") ? api.get("/users", { params: { per_page: 1 } }) : Promise.resolve(null),
    ])
      .then(([contents, categories, tags, users]) => {
        setStats({
          contents: contents.data.meta.total,
          published: contents.data.data.filter((c: RecentContent) => c.status === "منتشر شده").length,
          pending: contents.data.data.filter((c: RecentContent) => c.status === "در انتظار بررسی").length,
          categories: categories.data.meta.total,
          tags: tags.data.meta.total,
          users: users?.data?.meta?.total ?? 0,
        });
        setRecent(contents.data.data);
      })
      .finally(() => setLoading(false));
  }, [hasRole]);

  const statCards: { label: string; value: number; icon: LucideIcon; color: string }[] = [
    { label: "کل محتوا", value: stats.contents, icon: FileText, color: "bg-blue-100" },
    { label: "منتشر شده", value: stats.published, icon: CheckCircle2, color: "bg-green-100" },
    { label: "در انتظار بررسی", value: stats.pending, icon: Clock, color: "bg-yellow-100" },
    { label: "دسته‌بندی‌ها", value: stats.categories, icon: FolderOpen, color: "bg-purple-100" },
    { label: "کلیدواژه‌ها", value: stats.tags, icon: Tags, color: "bg-pink-100" },
    ...(hasRole("مدیر")
      ? [{ label: "کاربران", value: stats.users, icon: Users, color: "bg-indigo-100" }]
      : []),
  ];

  if (loading) {
    return <div className="text-gray-400 p-8">در حال بارگذاری...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">داشبورد</h1>
        <p className="text-gray-500 mt-1">خوش آمدید، {user?.name} 👋</p>
      </div>

      <motion.div
        initial="hidden"
        animate="show"
        variants={{ show: { transition: { staggerChildren: 0.08 } } }}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        {statCards.map((card) => (
          <motion.div
            key={card.label}
            variants={{
              hidden: { opacity: 0, y: 20 },
              show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 120, damping: 18 } },
            }}
            className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{card.label}</p>
                {/* شمارنده متحرک انیمیت‌یوآی */}
                <AnimatedNumber value={card.value} className="text-3xl font-bold text-gray-800 mt-1" />
              </div>
              <div className={`w-12 h-12 rounded-xl ${card.color} flex items-center justify-center`}>
                <card.icon className="w-6 h-6 text-gray-700" />
              </div>
            </div>
          </motion.div>
        ))}
      </motion.div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="p-5 border-b border-gray-100">
          <h2 className="font-bold text-gray-800">آخرین محتواها</h2>
        </div>
        <div className="divide-y divide-gray-50">
          {recent.length === 0 ? (
            <p className="p-5 text-gray-400 text-sm">موردی یافت نشد</p>
          ) : (
            recent.map((item) => (
              <div
                key={item.id}
                className="p-4 flex items-center justify-between hover:bg-gray-50"
              >
                <div>
                  <p className="text-sm font-medium text-gray-800">{item.title}</p>
                  <p className="text-xs text-gray-400 mt-1">
                    {toJalali(item.created_at, "relative")}
                  </p>
                </div>
                <StatusBadge status={item.status} />
              </div>
            ))
          )}
        </div>
      </div>

      {/* امنیت: ورود دومرحله‌ای و نشست‌ها */}
      <SecuritySettings />
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const s = statusConfig[status] || { label: status, class: "bg-gray-100 text-gray-600" };
  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${s.class}`}>
      {s.label}
    </span>
  );
}
