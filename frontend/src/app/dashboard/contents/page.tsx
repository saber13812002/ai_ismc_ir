"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import api from "@/lib/api";
import { getErrorMessage } from "@/lib/api-error";
import { useAuth } from "@/lib/auth-context";
import { toJalali } from "@/lib/jalali";
import Pagination from "@/components/Pagination";
import { showToast } from "@/components/Toast";
import { useDialog } from "@/components/DialogProvider";

interface Content {
  id: number;
  title: string;
  slug: string;
  status: string;
  type: string;
  author?: { name: string };
  category?: { name: string };
  tags?: { name: string }[];
  created_at: string;
}

interface Category {
  id: number;
  name: string;
}

const statusConfig: Record<string, { label: string; class: string }> = {
  "پیش‌نویس": { label: "پیش‌نویس", class: "bg-gray-100 text-gray-600" },
  "در انتظار بررسی": { label: "در انتظار", class: "bg-yellow-100 text-yellow-700" },
  "منتشر شده": { label: "منتشر", class: "bg-green-100 text-green-700" },
  "رد شده": { label: "رد شده", class: "bg-red-100 text-red-700" },
};

const typeLabels: Record<string, string> = {
  "مقاله": "مقاله",
  "صفحه": "صفحه",
  "خبر": "خبر",
};

export default function ContentsPage() {
  const { hasRole } = useAuth();
  const { confirm, prompt } = useDialog();
  const [contents, setContents] = useState<Content[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    from: 0,
    to: 0,
    per_page: 15,
  });

  const [filters, setFilters] = useState({
    search: "",
    status: "",
    type: "",
    category_id: "",
    sort_by: "created_at",
    sort_dir: "desc",
  });

  const [page, setPage] = useState(1);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const params = { ...filters, page, per_page: 15 };
    Object.keys(params).forEach((k) => {
      if (params[k as keyof typeof params] === "") delete (params as any)[k];
    });

    try {
      const res = await api.get("/contents", { params });
      setContents(res.data.data);
      setMeta(res.data.meta);
    } catch (err) {
      // خطاهای سراسری (5xx/شبکه) توسط interceptor اعلان می‌شوند
      console.error("خطا در دریافت محتواها:", err);
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    api.get("/categories", { params: { per_page: 100 } }).then((res) => {
      setCategories(res.data.data);
    });
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const handleDelete = async (id: number) => {
    const ok = await confirm({
      title: "حذف محتوا",
      message: "آیا از حذف این محتوا مطمئن هستید؟",
      confirmText: "حذف",
      danger: true,
    });
    if (!ok) return;
    try {
      const res = await api.delete(`/contents/${id}`);
      setContents((prev) => prev.filter((item) => item.id !== id));
      showToast("success", res.data?.message || "محتوا با موفقیت حذف شد.");
      fetchData();
    } catch (err) {
      showToast("error", getErrorMessage(err));
    }
  };

  const handleAction = async (id: number, action: string) => {
    try {
      if (action === "submit") {
        await api.post(`/contents/${id}/submit`);
      } else if (action === "publish") {
        await api.post(`/contents/${id}/publish`);
      } else if (action === "unpublish") {
        await api.post(`/contents/${id}/unpublish`);
      } else if (action === "reject") {
        const reason = await prompt({
          title: "رد محتوا",
          message: "دلیل رد این محتوا را وارد کنید:",
          confirmText: "رد محتوا",
          placeholder: "دلیل رد...",
          danger: true,
        });
        if (!reason) return;
        await api.post(`/contents/${id}/reject`, { rejection_reason: reason });
      }
      fetchData();
    } catch (err) {
      showToast("error", getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">مدیریت محتوا</h1>
          <p className="text-gray-500 mt-1 text-sm">مدیریت مقالات و صفحات</p>
        </div>
        <Link
          href="/dashboard/contents/new"
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
        >
          + محتوای جدید
        </Link>
      </div>

      {/* فیلترها */}
      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            placeholder="جستجو..."
            value={filters.search}
            onChange={(e) => handleFilterChange("search", e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
          />
          <select
            value={filters.status}
            onChange={(e) => handleFilterChange("status", e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">همه وضعیت‌ها</option>
            <option value="پیش‌نویس">پیش‌نویس</option>
            <option value="در انتظار بررسی">در انتظار بررسی</option>
            <option value="منتشر شده">منتشر شده</option>
            <option value="رد شده">رد شده</option>
          </select>
          <select
            value={filters.type}
            onChange={(e) => handleFilterChange("type", e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">همه انواع</option>
            <option value="مقاله">مقاله</option>
            <option value="صفحه">صفحه</option>
            <option value="خبر">خبر</option>
          </select>
          <select
            value={filters.category_id}
            onChange={(e) => handleFilterChange("category_id", e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">همه دسته‌ها</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* جدول */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="px-4 py-3 text-sm font-medium text-gray-600">عنوان</th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600">نوع</th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600">دسته</th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600">نویسنده</th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600">وضعیت</th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600">تاریخ</th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-gray-400">
                    در حال بارگذاری...
                  </td>
                </tr>
              ) : contents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-gray-400">
                    موردی یافت نشد
                  </td>
                </tr>
              ) : (
                contents.map((content) => (
                  <tr key={content.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-800 font-medium">
                      {content.title}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {typeLabels[content.type] || content.type}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {content.category?.name || "—"}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {content.author?.name || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={content.status} />
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {toJalali(content.created_at, "date")}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 flex-wrap">
                        <Link
                          href={`/dashboard/contents/${content.id}`}
                          className="px-2 py-1 text-xs text-blue-600 hover:bg-blue-50 rounded"
                        >
                          ویرایش
                        </Link>
                        {content.status === "پیش‌نویس" && (
                          <button
                            onClick={() => handleAction(content.id, "submit")}
                            className="px-2 py-1 text-xs text-yellow-600 hover:bg-yellow-50 rounded"
                          >
                            ارسال
                          </button>
                        )}
                        {content.status === "در انتظار بررسی" && hasRole(["مدیر", "ویراستار"]) && (
                          <>
                            <button
                              onClick={() => handleAction(content.id, "publish")}
                              className="px-2 py-1 text-xs text-green-600 hover:bg-green-50 rounded"
                            >
                              تأیید
                            </button>
                            <button
                              onClick={() => handleAction(content.id, "reject")}
                              className="px-2 py-1 text-xs text-red-600 hover:bg-red-50 rounded"
                            >
                              رد
                            </button>
                          </>
                        )}
                        {content.status === "منتشر شده" && hasRole(["مدیر", "ویراستار"]) && (
                          <button
                            onClick={() => handleAction(content.id, "unpublish")}
                            className="px-2 py-1 text-xs text-orange-600 hover:bg-orange-50 rounded"
                          >
                            لغو انتشار
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(content.id)}
                          className="px-2 py-1 text-xs text-red-600 hover:bg-red-50 rounded"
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

        {!loading && contents.length > 0 && (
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

function StatusBadge({ status }: { status: string }) {
  const s = statusConfig[status] || { label: status, class: "bg-gray-100 text-gray-600" };
  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${s.class}`}>
      {s.label}
    </span>
  );
}
