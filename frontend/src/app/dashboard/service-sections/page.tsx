"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import api from "@/lib/api";
import { getErrorMessage } from "@/lib/api-error";
import { toJalali } from "@/lib/jalali";
import { showToast } from "@/components/Toast";
import { useDialog } from "@/components/DialogProvider";

interface ServiceSection {
  id: number;
  section_type: string;
  title: string;
  subtitle: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
}

const sectionTypeLabels: Record<string, string> = {
  hero: "بخش قهرمان",
  advantages: "مزایا",
  workflow: "روند کار",
  cta: "فراخوان به اقدام",
};

export default function ServiceSectionsPage() {
  const { confirm } = useDialog();
  const [sections, setSections] = useState<ServiceSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (typeFilter) params.section_type = typeFilter;

      const res = await api.get("/admin/service-sections", { params });
      setSections(res.data.data);
    } catch (err) {
      showToast("error", getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [typeFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleDelete = async (id: number) => {
    const ok = await confirm({
      title: "حذف بخش",
      message: "آیا از حذف این بخش مطمئن هستید؟",
      confirmText: "حذف",
      danger: true,
    });
    if (!ok) return;

    try {
      const res = await api.delete(`/admin/service-sections/${id}`);
      setSections((prev) => prev.filter((item) => item.id !== id));
      showToast("success", res.data?.message || "بخش با موفقیت حذف شد.");
      fetchData();
    } catch (err) {
      showToast("error", getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">
            بخش‌های سرویس
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm">
            مدیریت بخش‌های صفحه خدمات
          </p>
        </div>
        <Link
          href="/dashboard/service-sections/new"
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
        >
          + بخش جدید
        </Link>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-100 dark:border-gray-700">
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="w-full md:w-64 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
        >
          <option value="">همه انواع</option>
          {Object.entries(sectionTypeLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-900 border-b border-gray-100 dark:border-gray-700">
                <th className="px-4 py-3 text-sm font-medium text-gray-600 dark:text-gray-300">
                  عنوان
                </th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600 dark:text-gray-300">
                  زیرعنوان
                </th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600 dark:text-gray-300">
                  نوع بخش
                </th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600 dark:text-gray-300">
                  وضعیت
                </th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600 dark:text-gray-300">
                  ترتیب
                </th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600 dark:text-gray-300">
                  تاریخ
                </th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600 dark:text-gray-300">
                  عملیات
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-gray-400">
                    در حال بارگذاری...
                  </td>
                </tr>
              ) : sections.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-gray-400">
                    موردی یافت نشد
                  </td>
                </tr>
              ) : (
                sections.map((section) => (
                  <tr
                    key={section.id}
                    className="hover:bg-gray-50 dark:hover:bg-gray-700"
                  >
                    <td className="px-4 py-3 text-sm font-medium text-gray-800 dark:text-gray-100">
                      {section.title}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                      {section.subtitle || "—"}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                      {sectionTypeLabels[section.section_type] ||
                        section.section_type}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                          section.is_active
                            ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300"
                            : "bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400"
                        }`}
                      >
                        {section.is_active ? "فعال" : "غیرفعال"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                      {section.sort_order}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                      {toJalali(section.created_at, "date")}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <Link
                          href={`/dashboard/service-sections/${section.id}`}
                          className="px-2 py-1 text-xs text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"
                        >
                          ویرایش
                        </Link>
                        <button
                          onClick={() => handleDelete(section.id)}
                          className="px-2 py-1 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                        >
                          حذف
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}