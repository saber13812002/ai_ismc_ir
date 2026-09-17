"use client";

import { useState, useEffect, useCallback } from "react";
import api from "@/lib/api";
import { getErrorMessage } from "@/lib/api-error";
import { toJalali } from "@/lib/jalali";
import Pagination from "@/components/Pagination";
import { showToast } from "@/components/Toast";
import { useDialog } from "@/components/DialogProvider";

interface Tag {
  id: number;
  name: string;
  slug: string;
  contents_count?: number;
  created_at: string;
}

export default function TagsPage() {
  const { confirm } = useDialog();
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState({
    current_page: 1, last_page: 1, total: 0, from: 0, to: 0, per_page: 15,
  });
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  // Inline create
  const [newTag, setNewTag] = useState("");

  // Edit modal
  const [editTag, setEditTag] = useState<Tag | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const params: any = { page, per_page: 15 };
    if (search) params.search = search;
    const res = await api.get("/tags", { params });
    setTags(res.data.data);
    setMeta(res.data.meta);
    setLoading(false);
  }, [page, search]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTag.trim()) return;
    try {
      await api.post("/tags", { name: newTag.trim() });
      setNewTag("");
      fetchData();
    } catch (err) {
      showToast("error", getErrorMessage(err));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTag) return;
    try {
      await api.put(`/tags/${editTag.id}`, { name: editTag.name });
      setEditTag(null);
      fetchData();
    } catch (err) {
      showToast("error", getErrorMessage(err));
    }
  };

  const handleDelete = async (id: number) => {
    const ok = await confirm({
      title: "حذف کلیدواژه",
      message: "آیا از حذف این کلیدواژه مطمئن هستید؟",
      confirmText: "حذف",
      danger: true,
    });
    if (!ok) return;
    try {
      const res = await api.delete(`/tags/${id}`);
      setTags((prev) => prev.filter((item) => item.id !== id));
      showToast("success", res.data?.message || "کلیدواژه با موفقیت حذف شد.");
      fetchData();
    } catch (err) {
      showToast("error", getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">کلیدواژه‌ها</h1>
        <p className="text-gray-500 mt-1 text-sm">مدیریت برچسب‌ها و کلیدواژه‌های محتوا</p>
      </div>

      {/* Inline create */}
      <form onSubmit={handleCreate} className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 flex gap-3">
        <input
          type="text"
          placeholder="نام کلیدواژه جدید..."
          value={newTag}
          onChange={(e) => setNewTag(e.target.value)}
          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium">
          افزودن
        </button>
      </form>

      {/* Search */}
      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
        <input
          type="text"
          placeholder="جستجو..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="px-4 py-3 text-sm font-medium text-gray-600">نام</th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600">نامک</th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600">تعداد محتوا</th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600">تاریخ</th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">در حال بارگذاری...</td></tr>
              ) : tags.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">موردی یافت نشد</td></tr>
              ) : (
                tags.map((tag) => (
                  <tr key={tag.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium text-gray-800">{tag.name}</td>
                    <td className="px-4 py-3 text-sm text-gray-500" dir="ltr">{tag.slug}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{tag.contents_count ?? 0}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{toJalali(tag.created_at, "date")}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <button onClick={() => setEditTag({ ...tag })} className="px-2 py-1 text-xs text-blue-600 hover:bg-blue-50 rounded">ویرایش</button>
                        <button onClick={() => handleDelete(tag.id)} className="px-2 py-1 text-xs text-red-600 hover:bg-red-50 rounded">حذف</button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {!loading && tags.length > 0 && (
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

      {/* Edit Modal */}
      {editTag && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setEditTag(null)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-gray-800 mb-4">ویرایش کلیدواژه</h2>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">نام *</label>
                <input
                  type="text" required
                  value={editTag.name}
                  onChange={(e) => setEditTag({ ...editTag, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium">ذخیره</button>
                <button type="button" onClick={() => setEditTag(null)} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm">انصراف</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
