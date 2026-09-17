"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import { getErrorMessage } from "@/lib/api-error";
import { showToast } from "@/components/Toast";
import { useDialog } from "@/components/DialogProvider";
import {
  Menu,
  Plus,
  Trash2,
  GripVertical,
  Loader2,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Link,
  FileText,
  FolderOpen,
} from "lucide-react";

interface MenuItem {
  id: number;
  title: string;
  url: string;
  type: string;
  parent_id: number | null;
  location: string;
  sort_order: number;
  is_active: boolean;
  icon: string | null;
  children?: MenuItem[];
}

const locationLabels: Record<string, string> = {
  main: "منوی اصلی (هدر)",
  footer: "فوتر",
  header: "هدر",
};

const typeLabels: Record<string, string> = {
  link: "لینک داخلی",
  category: "دسته‌بندی",
  page: "صفحه اختصاصی",
  external: "لینک خارجی",
};

const quickLinks = [
  { title: "صفحه اصلی", url: "/", type: "link" },
  { title: "دسته‌بندی‌ها", url: "/categories", type: "link" },
  { title: "جستجو", url: "/search", type: "link" },
];

interface Page {
  id: number;
  title: string;
  slug: string;
}

export default function MenusPage() {
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [location, setLocation] = useState("main");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set());
  const { confirm } = useDialog();

  const [pages, setPages] = useState<Page[]>([]);
  const [pageSearch, setPageSearch] = useState("");
  const [showPageDropdown, setShowPageDropdown] = useState(false);

  const [form, setForm] = useState({
    title: "",
    url: "",
    type: "link",
    parent_id: null as number | null,
    is_active: true,
  });

  useEffect(() => {
    fetchMenus();
    fetchPages();
  }, [location]);

  const fetchPages = async () => {
    try {
      const res = await api.get("/contents", {
        params: { type: "صفحه", per_page: 100, status: "منتشر شده" },
      });
      setPages(res.data.data);
    } catch {
      // خطا نادیده گرفته میشه
    }
  };

  const selectPage = (page: Page) => {
    setForm({
      ...form,
      title: form.title || page.title,
      url: `/page/${page.slug}`,
      type: "page",
    });
    setPageSearch("");
    setShowPageDropdown(false);
  };

  const filteredPages = pages.filter(
    (p) => !pageSearch || p.title.includes(pageSearch) || p.slug.includes(pageSearch)
  );

  // بستن dropdown با کلیک بیرون
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('[data-page-selector]')) {
        setShowPageDropdown(false);
      }
    };
    if (showPageDropdown) {
      document.addEventListener('mousedown', handleClick);
    }
    return () => document.removeEventListener('mousedown', handleClick);
  }, [showPageDropdown]);

  const fetchMenus = async () => {
    setLoading(true);
    try {
      const res = await api.get("/menus", {
        params: { location, tree: true },
      });
      setMenus(res.data.data);
    } catch (err) {
      showToast("error", getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title || !form.url) return;

    setSaving(true);
    try {
      const payload = { ...form, location };
      if (editingId) {
        await api.put(`/menus/${editingId}`, payload);
        showToast("success", "آیتم منو بروزرسانی شد.");
      } else {
        await api.post("/menus", payload);
        showToast("success", "آیتم منو اضافه شد.");
      }
      resetForm();
      fetchMenus();
    } catch (err) {
      showToast("error", getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    const ok = await confirm({
      title: "حذف آیتم منو",
      message: "آیا از حذف این آیتم اطمینان دارید؟",
      confirmText: "حذف",
      danger: true,
    });
    if (!ok) return;

    try {
      const res = await api.delete(`/menus/${id}`);
      setMenus((prev) => prev.filter((item) => item.id !== id));
      showToast("success", res.data?.message || "آیتم منو با موفقیت حذف شد.");
      fetchMenus();
    } catch (err) {
      showToast("error", getErrorMessage(err));
    }
  };

  const handleToggle = async (item: MenuItem) => {
    try {
      await api.put(`/menus/${item.id}`, { is_active: !item.is_active });
      fetchMenus();
    } catch (err) {
      showToast("error", getErrorMessage(err));
    }
  };

  const handleEdit = (item: MenuItem) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      url: item.url,
      type: item.type,
      parent_id: item.parent_id,
      is_active: item.is_active,
    });
    setShowForm(true);
  };

  const handleQuickAdd = (quick: { title: string; url: string; type: string }) => {
    setForm({ title: quick.title, url: quick.url, type: quick.type, parent_id: null, is_active: true });
    setShowForm(true);
  };

  const resetForm = () => {
    setForm({ title: "", url: "", type: "link", parent_id: null, is_active: true });
    setEditingId(null);
    setShowForm(false);
    setShowPageDropdown(false);
    setPageSearch("");
  };

  const toggleExpand = (id: number) => {
    const next = new Set(expandedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setExpandedIds(next);
  };

  const renderItems = (items: MenuItem[], depth = 0) => {
    return items.map((item) => (
      <div key={item.id} style={{ marginRight: depth * 24 }}>
        <div className={`flex items-center gap-2 p-3 rounded-lg border ${
          item.is_active
            ? "bg-white dark:bg-gray-900 border-gray-100 dark:border-gray-800"
            : "bg-gray-50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700 opacity-60"
        }`}>
          <GripVertical className="w-4 h-4 text-gray-300 dark:text-gray-600 shrink-0" />

          {item.children && item.children.length > 0 && (
            <button onClick={() => toggleExpand(item.id)} className="text-gray-400 hover:text-gray-600">
              {expandedIds.has(item.id) ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          )}

          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-800 dark:text-gray-100 truncate">{item.title}</p>
            <p className="text-xs text-gray-400 truncate" dir="ltr">{item.url}</p>
          </div>

          <span className="text-xs bg-gray-100 dark:bg-gray-800 text-gray-500 rounded px-2 py-0.5">
            {typeLabels[item.type] || item.type}
          </span>

          <button onClick={() => handleToggle(item)} className={`w-8 h-5 rounded-full transition-colors ${
            item.is_active ? "bg-green-500" : "bg-gray-300 dark:bg-gray-600"
          }`} title={item.is_active ? "غیرفعال" : "فعال"}>
            <span className={`block w-3.5 h-3.5 rounded-full bg-white shadow transition-transform ${
              item.is_active ? "translate-x-4" : "translate-x-0.5"
            }`} />
          </button>

          <button onClick={() => handleEdit(item)} className="p-1.5 text-gray-400 hover:text-blue-600 transition-colors" title="ویرایش">
            <Link className="w-4 h-4" />
          </button>

          <button onClick={() => handleDelete(item.id)} className="p-1.5 text-gray-400 hover:text-red-600 transition-colors" title="حذف">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        {item.children && item.children.length > 0 && expandedIds.has(item.id) && (
          <div className="mt-1">{renderItems(item.children, depth + 1)}</div>
        )}
      </div>
    ));
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* سربرگ */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
            <Menu className="w-6 h-6 text-blue-600" />
            مدیریت منو
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            آیتم‌های منوی سایت عمومی را مدیریت کنید
          </p>
        </div>
        <button
          onClick={() => { resetForm(); setShowForm(true); }}
          className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
        >
          <Plus className="w-4 h-4" />
          افزودن آیتم
        </button>
      </div>

      {/* تب‌های موقعیت */}
      <div className="flex gap-2">
        {Object.entries(locationLabels).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setLocation(key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              location === key
                ? "bg-blue-600 text-white"
                : "bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* لینک‌های سریع */}
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
        <p className="text-xs font-medium text-blue-700 dark:text-blue-300 mb-2">لینک‌های پیشنهادی:</p>
        <div className="flex flex-wrap gap-2">
          {quickLinks.map((ql) => (
            <button
              key={ql.url}
              onClick={() => handleQuickAdd(ql)}
              className="flex items-center gap-1 px-3 py-1.5 bg-white dark:bg-gray-800 border border-blue-200 dark:border-blue-700 rounded-full text-xs text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors"
            >
              <Plus className="w-3 h-3" />
              {ql.title}
            </button>
          ))}
        </div>
      </div>

      {/* فرم افزودن/ویرایش */}
      {showForm && (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-5">
          <h3 className="font-bold text-gray-800 dark:text-gray-100 mb-4">
            {editingId ? "ویرایش آیتم منو" : "افزودن آیتم منو"}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">عنوان</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                  className="w-full px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 text-sm focus:ring-2 focus:ring-blue-500/40 outline-none"
                  placeholder="مثلاً: دسته‌بندی‌ها"
                />
              </div>
              <div className="relative" data-page-selector>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">آدرس (URL)</label>
                {form.type === "page" ? (
                  <>
                    <input
                      type="text"
                      value={form.url}
                      readOnly
                      className="w-full px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-600 dark:text-gray-400 text-sm cursor-not-allowed"
                      placeholder="یک صفحه انتخاب کنید"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPageDropdown(!showPageDropdown)}
                      className="absolute left-2 top-8 text-xs text-blue-600 hover:text-blue-700 dark:text-blue-400"
                    >
                      انتخاب صفحه
                    </button>
                    {showPageDropdown && (
                      <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                        <div className="p-2 border-b border-gray-100 dark:border-gray-700">
                          <input
                            type="text"
                            value={pageSearch}
                            onChange={(e) => setPageSearch(e.target.value)}
                            placeholder="جستجو..."
                            className="w-full px-2 py-1 text-sm border border-gray-200 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 outline-none"
                            autoFocus
                          />
                        </div>
                        {filteredPages.length === 0 ? (
                          <div className="px-4 py-3 text-sm text-gray-400">صفحه‌ای یافت نشد</div>
                        ) : (
                          filteredPages.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => selectPage(p)}
                              className="w-full px-4 py-2 text-right text-sm hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200"
                            >
                              {p.title}
                              <span className="text-xs text-gray-400 mr-2" dir="ltr">/page/{p.slug}</span>
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </>
                ) : (
                  <input
                    type="text"
                    value={form.url}
                    onChange={(e) => setForm({ ...form, url: e.target.value })}
                    required
                    dir="ltr"
                    className="w-full px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 text-sm focus:ring-2 focus:ring-blue-500/40 outline-none"
                    placeholder="/categories"
                  />
                )}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">نوع</label>
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 text-sm focus:ring-2 focus:ring-blue-500/40 outline-none"
                >
                  <option value="link">لینک داخلی</option>
                  <option value="category">دسته‌بندی</option>
                  <option value="page">صفحه اختصاصی</option>
                  <option value="external">لینک خارجی</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">والد (اختیاری)</label>
                <select
                  value={form.parent_id || ""}
                  onChange={(e) => setForm({ ...form, parent_id: e.target.value ? Number(e.target.value) : null })}
                  className="w-full px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 text-sm focus:ring-2 focus:ring-blue-500/40 outline-none"
                >
                  <option value="">— بدون والد —</option>
                  {menus.map((m) => (
                    <option key={m.id} value={m.id}>{m.title}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">فعال</span>
              </label>
              <div className="flex-1" />
              <button type="submit" disabled={saving} className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium disabled:opacity-50 transition-colors">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {editingId ? "بروزرسانی" : "افزودن"}
              </button>
              <button type="button" onClick={resetForm} className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
                انصراف
              </button>
            </div>
          </form>
        </div>
      )}

      {/* لیست منو */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
        </div>
      ) : menus.length === 0 ? (
        <div className="text-center py-12 text-gray-500 dark:text-gray-400">
          هنوز آیتمی در این منو تعریف نشده است.
        </div>
      ) : (
        <div className="space-y-2">
          {renderItems(menus)}
        </div>
      )}
    </div>
  );
}
