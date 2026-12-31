"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import { getErrorMessage } from "@/lib/api-error";
import { showToast } from "@/components/Toast";
import { useDialog } from "@/components/DialogProvider";
import {
  Mail,
  Trash2,
  Loader2,
  Search,
  Download,
  CheckCircle,
  XCircle,
  Users,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";

interface Subscriber {
  id: number;
  email: string;
  name: string | null;
  is_active: boolean;
  created_at: string;
}

interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export default function NewsletterPage() {
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const { confirm } = useDialog();

  const fetchSubscribers = async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (statusFilter !== "") params.set("is_active", statusFilter);
      params.set("page", String(page));

      const res = await api.get(`/newsletter-subscribers?${params.toString()}`);
      setSubscribers(res.data.data || []);
      setMeta(res.data);
    } catch (err) {
      showToast("error", getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubscribers(currentPage);
  }, [currentPage, search, statusFilter]);

  const handleToggleActive = async (subscriber: Subscriber) => {
    try {
      await api.patch(`/newsletter-subscribers/${subscriber.id}`, {
        is_active: !subscriber.is_active,
      });
      showToast("success", subscriber.is_active ? "مشترک غیرفعال شد" : "مشترک فعال شد");
      fetchSubscribers(currentPage);
    } catch (err) {
      showToast("error", getErrorMessage(err));
    }
  };

  const handleDelete = async (id: number) => {
    const confirmed = await confirm({
      title: "حذف مشترک",
      message: "آیا از حذف این مشترک مطمئن هستید؟",
      confirmText: "حذف",
      cancelText: "انصراف",
      danger: true,
    });
    if (!confirmed) return;

    try {
      await api.delete(`/newsletter-subscribers/${id}`);
      showToast("success", "مشترک حذف شد");
      fetchSubscribers(currentPage);
    } catch (err) {
      showToast("error", getErrorMessage(err));
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;

    const confirmed = await confirm({
      title: "حذف گروهی",
      message: `آیا از حذف ${selectedIds.length} مشترک انتخاب‌شده مطمئن هستید؟`,
      confirmText: "حذف",
      cancelText: "انصراف",
      danger: true,
    });
    if (!confirmed) return;

    try {
      await api.post("/newsletter-subscribers/bulk-delete", { ids: selectedIds });
      showToast("success", "مشترکان انتخاب‌شده حذف شدند");
      setSelectedIds([]);
      fetchSubscribers(currentPage);
    } catch (err) {
      showToast("error", getErrorMessage(err));
    }
  };

  const handleExport = async () => {
    try {
      const res = await api.get("/newsletter-subscribers/export");
      const data = res.data.data || [];
      
      // Create CSV content
      const headers = ["ایمیل", "نام", "وضعیت", "تاریخ عضویت"];
      const rows = data.map((s: Subscriber) => [
        s.email,
        s.name || "",
        s.is_active ? "فعال" : "غیرفعال",
        new Date(s.created_at).toLocaleDateString("fa-IR"),
      ]);
      
      const csvContent = [headers, ...rows]
        .map(row => row.map((cell: string) => `"${cell}"`).join(","))
        .join("\n");
      
      // Add BOM for UTF-8 support in Excel
      const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `newsletter-subscribers-${new Date().toISOString().split("T")[0]}.csv`;
      link.click();
      
      showToast("success", "فایل CSV دانلود شد");
    } catch (err) {
      showToast("error", getErrorMessage(err));
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === subscribers.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(subscribers.map((s) => s.id));
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Mail className="w-8 h-8 text-blue-600" />
          <div>
            <h1 className="text-2xl font-bold">مشترکان خبرنامه</h1>
            <p className="text-sm text-gray-500">
              مدیریت مشترکان خبرنامه سایت
            </p>
          </div>
        </div>
        <button
          onClick={handleExport}
          className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
        >
          <Download className="w-4 h-4" />
          خروجی CSV
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow">
          <div className="flex items-center gap-3">
            <Users className="w-8 h-8 text-blue-600" />
            <div>
              <p className="text-sm text-gray-500">کل مشترکان</p>
              <p className="text-2xl font-bold">{meta?.total || 0}</p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow">
          <div className="flex items-center gap-3">
            <CheckCircle className="w-8 h-8 text-green-600" />
            <div>
              <p className="text-sm text-gray-500">فعال</p>
              <p className="text-2xl font-bold">
                {subscribers.filter((s) => s.is_active).length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow">
          <div className="flex items-center gap-3">
            <XCircle className="w-8 h-8 text-red-600" />
            <div>
              <p className="text-sm text-gray-500">غیرفعال</p>
              <p className="text-2xl font-bold">
                {subscribers.filter((s) => !s.is_active).length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[200px] relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="جستجو در ایمیل یا نام..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pr-10 pl-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
        >
          <option value="">همه</option>
          <option value="1">فعال</option>
          <option value="0">غیرفعال</option>
        </select>
        {selectedIds.length > 0 && (
          <button
            onClick={handleBulkDelete}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            حذف {selectedIds.length} انتخاب‌شده
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          </div>
        ) : subscribers.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <Mail className="w-12 h-12 mx-auto mb-3 text-gray-400" />
            <p>هیچ مشترکی یافت نشد</p>
          </div>
        ) : (
          <>
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-4 py-3 text-right">
                    <input
                      type="checkbox"
                      checked={selectedIds.length === subscribers.length && subscribers.length > 0}
                      onChange={toggleSelectAll}
                      className="w-4 h-4"
                    />
                  </th>
                  <th className="px-4 py-3 text-right text-sm font-medium">ایمیل</th>
                  <th className="px-4 py-3 text-right text-sm font-medium">نام</th>
                  <th className="px-4 py-3 text-right text-sm font-medium">وضعیت</th>
                  <th className="px-4 py-3 text-right text-sm font-medium">تاریخ عضویت</th>
                  <th className="px-4 py-3 text-right text-sm font-medium">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {subscribers.map((subscriber) => (
                  <tr key={subscriber.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(subscriber.id)}
                        onChange={() => toggleSelect(subscriber.id)}
                        className="w-4 h-4"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Mail className="w-4 h-4 text-gray-400" />
                        <span className="text-sm">{subscriber.email}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {subscriber.name || <span className="text-gray-400">—</span>}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleToggleActive(subscriber)}
                        className="flex items-center gap-1"
                      >
                        {subscriber.is_active ? (
                          <>
                            <CheckCircle className="w-4 h-4 text-green-600" />
                            <span className="text-sm text-green-600">فعال</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-4 h-4 text-red-600" />
                            <span className="text-sm text-red-600">غیرفعال</span>
                          </>
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {new Date(subscriber.created_at).toLocaleDateString("fa-IR")}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleDelete(subscriber.id)}
                        className="text-red-600 hover:text-red-700"
                        title="حذف"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Pagination */}
            {meta && meta.last_page > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 text-sm border rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                >
                  قبلی
                </button>
                <span className="text-sm text-gray-500">
                  صفحه {meta.current_page} از {meta.last_page}
                </span>
                <button
                  onClick={() => setCurrentPage((p) => Math.min(meta.last_page, p + 1))}
                  disabled={currentPage === meta.last_page}
                  className="px-4 py-2 text-sm border rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                >
                  بعدی
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}