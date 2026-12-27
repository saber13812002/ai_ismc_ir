"use client";

import { useState, useEffect, useCallback } from "react";
import api from "@/lib/api";
import { getErrorMessage } from "@/lib/api-error";
import { toJalali } from "@/lib/jalali";
import Pagination from "@/components/Pagination";
import { showToast } from "@/components/Toast";
import { useDialog } from "@/components/DialogProvider";
import { Trash2, RotateCcw } from "lucide-react";

interface TrashedContent {
  id: number;
  title: string;
  slug: string;
  deleted_at: string;
  published_at?: string | null;
  author?: { name: string };
  category?: { name: string };
}

export default function RecycleBinPage() {
  const { confirm } = useDialog();
  const [contents, setContents] = useState<TrashedContent[]>([]);
  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    from: 0,
    to: 0,
    per_page: 15,
  });
  const [page, setPage] = useState(1);

  const fetchTrashed = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/contents/trashed", {
        params: { page, per_page: 15 },
      });
      setContents(res.data.data);
      setMeta(res.data.meta);
    } catch (err) {
      console.error("خطا در دریافت محتوای حذف‌شده:", err);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchTrashed();
  }, [fetchTrashed]);

  const handleRestore = async (id: number) => {
    const ok = await confirm({
      title: "بازیابی محتوا",
      message: "آیا از بازیابی این محتوا مطمئن هستید؟",
      confirmText: "بازیابی",
    });
    if (!ok) return;

    try {
      await api.post(`/contents/${id}/restore`);
      showToast("success", "محتوا با موفقیت بازیابی شد.");
      fetchTrashed();
    } catch (err) {
      showToast("error", getErrorMessage(err));
    }
  };

  const handleForceDelete = async (id: number) => {
    const ok = await confirm({
      title: "حذف دائمی",
      message: "آیا از حذف دائمی این محتوا مطمئن هستید؟ این عمل قابل بازگشت نیست!",
      confirmText: "حذف دائمی",
      danger: true,
    });
    if (!ok) return;

    try {
      await api.delete(`/contents/${id}/force-delete`);
      showToast("success", "محتوا برای همیشه حذف شد.");
      fetchTrashed();
    } catch (err) {
      showToast("error", getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <Trash2 className="w-6 h-6 text-red-500" />
          سطل بازیافت
        </h1>
        <p className="text-gray-500 mt-1 text-sm">
          محتوای حذف‌شده را بازیابی یا برای همیشه حذف کنید
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="px-4 py-3 text-sm font-medium text-gray-600">عنوان</th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600">نامک</th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600">دسته</th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600">نویسنده</th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600">تاریخ حذف</th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600">تاریخ انتشار</th>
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
                    سطل بازیافت خالی است
                  </td>
                </tr>
              ) : (
                contents.map((content) => (
                  <tr key={content.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-800 font-medium">
                      {content.title}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500 font-mono" dir="ltr">
                      {content.slug}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {content.category?.name || "—"}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {content.author?.name || "—"}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {toJalali(content.deleted_at, "date")}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {content.published_at ? toJalali(content.published_at, "date") : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleRestore(content.id)}
                          className="px-3 py-1.5 text-xs text-green-600 hover:bg-green-50 rounded flex items-center gap-1"
                          title="بازیابی"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          بازیابی
                        </button>
                        <button
                          onClick={() => handleForceDelete(content.id)}
                          className="px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 rounded flex items-center gap-1"
                          title="حذف دائمی"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          حذف دائمی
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