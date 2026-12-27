"use client";

import { useState, useEffect, useCallback } from "react";
import api from "@/lib/api";
import { getErrorMessage } from "@/lib/api-error";
import { toJalali } from "@/lib/jalali";
import { toPreviewUrl } from "@/lib/media-url";
import Pagination from "@/components/Pagination";
import { showToast } from "@/components/Toast";
import { useDialog } from "@/components/DialogProvider";
import CoverImageUploader from "@/components/CoverImageUploader";

interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  is_active: boolean;
  parent_id: number | null;
  parent?: { name: string } | null;
  contents_count?: number;
  created_at: string;
}

export default function CategoriesPage() {
  const { confirm } = useDialog();
  const [categories, setCategories] = useState<Category[]>([]);
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState({
    current_page: 1, last_page: 1, total: 0, from: 0, to: 0, per_page: 15,
  });
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({
    name: "", slug: "", parent_id: "", description: "", image: null as string | null, is_active: true,
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    const params: any = { page, per_page: 15 };
    if (search) params.search = search;
    const res = await api.get("/categories", { params });
    setCategories(res.data.data);
    setMeta(res.data.meta);
    setLoading(false);
  }, [page, search]);

  useEffect(() => {
    api.get("/categories", { params: { per_page: 100 } }).then((res) => {
      setAllCategories(res.data.data);
    });
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openCreate = () => {
    setEditId(null);
    setForm({ name: "", slug: "", parent_id: "", description: "", image: null, is_active: true });
    setShowModal(true);
  };

  const openEdit = (cat: Category) => {
    setEditId(cat.id);
    setForm({
      name: cat.name,
      slug: cat.slug,
      parent_id: cat.parent_id?.toString() || "",
      description: cat.description || "",
      image: cat.image || null,
      is_active: cat.is_active,
    });
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = { ...form, parent_id: form.parent_id || null };
    try {
      if (editId) {
        await api.put(`/categories/${editId}`, data);
      } else {
        await api.post("/categories", data);
      }
      setShowModal(false);
      fetchData();
      api.get("/categories", { params: { per_page: 100 } }).then((res) => {
        setAllCategories(res.data.data);
      });
    } catch (err) {
      showToast("error", getErrorMessage(err));
    }
  };

  const handleDelete = async (id: number) => {
    const ok = await confirm({
      title: "حذف دسته‌بندی",
      message: "آیا از حذف این دسته‌بندی مطمئن هستید؟",
      confirmText: "حذف",
      danger: true,
    });
    if (!ok) return;
    try {
      const res = await api.delete(`/categories/${id}`);
      setCategories((prev) => prev.filter((item) => item.id !== id));
      showToast("success", res.data?.message || "دسته‌بندی با موفقیت حذف شد.");
      fetchData();
    } catch (err) {
      showToast("error", getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">دسته‌بندی‌ها</h1>
          <p className="text-gray-500 mt-1 text-sm">مدیریت دسته‌بندی محتوا</p>
        </div>
        <button
          onClick={openCreate}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
        >
          + دسته جدید
        </button>
      </div>

      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
        <input
          type="text"
          placeholder="جستجو در دسته‌ها..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="px-4 py-3 text-sm font-medium text-gray-600">تصویر</th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600">نام</th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600">نامک</th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600">دسته والد</th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600">تعداد محتوا</th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600">وضعیت</th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600">تاریخ</th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">در حال بارگذاری...</td></tr>
              ) : categories.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">موردی یافت نشد</td></tr>
              ) : (
                categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">{cat.image ? <img alt="" className="h-9 w-12 rounded-md object-cover" src={toPreviewUrl(cat.image) || cat.image} /> : <span className="text-xs text-gray-400">—</span>}</td>
                    <td className="px-4 py-3 text-sm font-medium text-gray-800">{cat.name}</td>
                    <td className="px-4 py-3 text-sm text-gray-500" dir="ltr">{cat.slug}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{cat.parent?.name || "—"}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{cat.contents_count ?? 0}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                        cat.is_active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                      }`}>
                        {cat.is_active ? "فعال" : "غیرفعال"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">{toJalali(cat.created_at, "date")}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <a
                          href={`${process.env.NEXT_PUBLIC_SITE_URL || 'https://ai.ismc.ir'}/categories/${cat.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2 py-1 text-xs text-gray-600 hover:bg-gray-50 rounded"
                          title="مشاهده در سایت"
                        >
                          پیش‌نمایش
                        </a>
                        <button onClick={() => openEdit(cat)} className="px-2 py-1 text-xs text-blue-600 hover:bg-blue-50 rounded">ویرایش</button>
                        <button onClick={() => handleDelete(cat.id)} className="px-2 py-1 text-xs text-red-600 hover:bg-red-50 rounded">حذف</button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {!loading && categories.length > 0 && (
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

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-gray-800 mb-4">
              {editId ? "ویرایش دسته" : "دسته جدید"}
            </h2>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">نام *</label>
                <input
                  type="text" required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">نامک (اختیاری)</label>
                <input
                  type="text" dir="ltr"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="خودی ساخته می‌شود"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">دسته والد</label>
                <select
                  value={form.parent_id}
                  onChange={(e) => setForm({ ...form, parent_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">بدون والد</option>
                  {allCategories.filter((c) => c.id !== editId).map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">توضیحات</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">تصویر دسته‌بندی</label>
                <p className="text-xs text-gray-400 mb-2">برای کارت ویژه در صفحهٔ اصلی استفاده می‌شود.</p>
                <CoverImageUploader value={form.image} onChange={(image) => setForm({ ...form, image })} />
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  className="w-4 h-4"
                />
                <span className="text-sm text-gray-700">فعال</span>
              </label>
              <div className="flex gap-3 pt-2">
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium">ذخیره</button>
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm">انصراف</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
