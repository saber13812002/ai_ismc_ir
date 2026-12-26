"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import api from "@/lib/api";
import { getErrorMessage } from "@/lib/api-error";
import { toJalali } from "@/lib/jalali";
import Pagination from "@/components/Pagination";
import { showToast } from "@/components/Toast";
import { useDialog } from "@/components/DialogProvider";

interface Service {
  id: number;
  title: string;
  slug: string;
  description: string | null;
  icon: string | null;
  category: string;
  is_active: boolean;
  sort_order: number;
  created_at: string;
}

const categoryLabels: Record<string, string> = {
  model: "مدل",
  media: "رسانه",
  platform: "پلتفرم",
  other: "سایر",
};

export default function ServicesPage() {
  const { confirm } = useDialog();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    from: 0,
    to: 0,
    per_page: 15,
  });
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [page, setPage] = useState(1);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { page, per_page: 15 };
      if (search) params.search = search;
      if (categoryFilter) params.category = categoryFilter;

      const res = await api.get("/admin/services", { params });
      setServices(res.data.data);
      setMeta(res.data.meta);
    } catch (err) {
      showToast("error", getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, search, categoryFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleDelete = async (id: number) => {
    const ok = await confirm({
      title: "حذف سرویس",
      message: "آیا از حذف این سرویس مطمئن هستید؟",
      confirmText: "حذف",
      danger: true,
    });
    if (!ok) return;

    try {
      const res = await api.delete(`/admin/services/${id}`);
      setServices((prev) => prev.filter((item) => item.id !== id));
      showToast("success", res.data?.message || "سرویس با موفقیت حذف شد.");
      fetchData();
    } catch (err) {
      showToast("error", getErrorMessage(err));
    }
  };

  const handleToggleActive = async (service: Service) => {
    try {
      const res = await api.put(`/admin/services/${service.id}`, {
        is_active: !service.is_active,
      });
      showToast("success", res.data?.message || "وضعیت سرویس به‌روزرسانی شد.");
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
            مدیریت خدمات
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm">
            مدیریت سرویس‌های ارائه شده
          </p>
        </div>
        <Link
          href="/dashboard/services/new"
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
        >
          + سرویس جدید
        </Link>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-100 dark:border-gray-700">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            type="text"
            placeholder="جستجو در سرویس‌ها..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
          />
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
          >
            <option value="">همه دسته‌بندی‌ها</option>
            {Object.entries(categoryLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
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
                  نامک
                </th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600 dark:text-gray-300">
                  دسته‌بندی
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
              ) : services.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-gray-400">
                    موردی یافت نشد
                  </td>
                </tr>
              ) : (
                services.map((service) => (
                  <tr
                    key={service.id}
                    className="hover:bg-gray-50 dark:hover:bg-gray-700"
                  >
                    <td className="px-4 py-3 text-sm font-medium text-gray-800 dark:text-gray-100">
                      {service.title}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400" dir="ltr">
                      {service.slug}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                      {categoryLabels[service.category] || service.category}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                          service.is_active
                            ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300"
                            : "bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400"
                        }`}
                      >
                        {service.is_active ? "فعال" : "غیرفعال"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                      {service.sort_order}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                      {toJalali(service.created_at, "date")}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <Link
                          href={`/dashboard/services/${service.id}`}
                          className="px-2 py-1 text-xs text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"
                        >
                          ویرایش
                        </Link>
                        <button
                          onClick={() => handleToggleActive(service)}
                          className="px-2 py-1 text-xs text-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 rounded"
                        >
                          {service.is_active ? "غیرفعال" : "فعال"}
                        </button>
                        <button
                          onClick={() => handleDelete(service.id)}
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
        {!loading && services.length > 0 && (
          <div className="p-4">
            <Pagination
              currentPage={meta.current_page}
              lastPage={meta.last_page}
              total={meta.total}
              from={meta.from}
              to={meta.to}
              perPage={meta.per_page}
              onPageChange={setPage}
            />
          </div>
        )}
      </div>
    </div>
  );
}