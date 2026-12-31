"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import api from "@/lib/api";
import { getErrorMessage } from "@/lib/api-error";
import { showToast } from "@/components/Toast";
import IconPickerModal from "@/components/IconPickerModal";
import { Search, X, Plus, ChevronUp, ChevronDown, Trash2 } from "lucide-react";

interface Service {
  id: number;
  title: string;
  en_title: string | null;
  slug: string;
  description: string | null;
  details: string | null;
  icon: string | null;
  category: string;
  filter: string | null;
  uses: string[] | null;
  link: string | null;
  is_active: boolean;
  sort_order: number;
  is_published: boolean;
  published_at: string | null;
  access_mode: string | null;
}

interface ContentLink {
  id: number;
  sort_order: number;
  relation_type: string;
  content: {
    id: number;
    title: string;
    slug: string;
    excerpt: string | null;
    cover_image: string | null;
    published_at: string | null;
  };
}

interface ContentResult {
  id: number;
  title: string;
  slug: string;
  status: string;
}

const relationTypeOptions = [
  { value: "related", label: "مرتبط" },
  { value: "tutorial", label: "آموزش" },
  { value: "documentation", label: "مستندات" },
  { value: "announcement", label: "اطلاعیه" },
];

const categoryOptions = [
  { value: "model", label: "مدل" },
  { value: "media", label: "رسانه" },
  { value: "platform", label: "پلتفرم" },
  { value: "other", label: "سایر" },
];

const filterOptions = [
  { value: "", label: "بدون فیلتر" },
  { value: "model", label: "توسعه و ارزیابی" },
  { value: "media", label: "پردازش صوت و تصویر" },
  { value: "platform", label: "دانش و زیرساخت" },
];

export default function EditServicePage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [iconPickerOpen, setIconPickerOpen] = useState(false);

  // حالت مدیریت محتوای مرتبط
  const [contentLinks, setContentLinks] = useState<ContentLink[]>([]);
  const [linksLoading, setLinksLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<ContentResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [attachOpen, setAttachOpen] = useState(false);
  const [attachRelationType, setAttachRelationType] = useState("related");

  const [form, setForm] = useState({
    title: "",
    en_title: "",
    slug: "",
    description: "",
    details: "",
    icon: "",
    category: "other",
    filter: "",
    uses: "",
    link: "",
    is_active: true,
    sort_order: 0,
    is_published: true,
    published_at: "",
    access_mode: "",
  });

  useEffect(() => {
    if (id === "new") {
      setLoading(false);
      return;
    }

    api
      .get(`/services/${id}`)
      .then((res) => {
        const service = res.data.data;
        setForm({
          title: service.title,
          en_title: service.en_title || "",
          slug: service.slug,
          description: service.description || "",
          details: service.details || "",
          icon: service.icon || "",
          category: service.category,
          filter: service.filter || "",
          uses: Array.isArray(service.uses) ? service.uses.join("\n") : "",
          link: service.link || "",
          is_active: service.is_active,
          sort_order: service.sort_order,
          is_published: service.is_published ?? true,
          published_at: service.published_at ? service.published_at.slice(0, 10) : "",
          access_mode: service.access_mode || "",
        });
        setLoading(false);
      })
      .catch((err) => {
        showToast("error", getErrorMessage(err));
        router.push("/dashboard/services");
      });

    // بارگذاری محتوای مرتبط سرویس
    fetchContentLinks();
  }, [id, router]);

  const fetchContentLinks = () => {
    if (id === "new") return;
    setLinksLoading(true);
    api
      .get(`/services/${id}/content-links`)
      .then((res) => {
        setContentLinks(res.data.data || []);
        setLinksLoading(false);
      })
      .catch(() => setLinksLoading(false));
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (query.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    api
      .get("/contents", { params: { search: query.trim(), per_page: 10 } })
      .then((res) => {
        const items = res.data?.data || [];
        // حذف مواردی که قبلاً متصل هستند
        const linkedIds = new Set(contentLinks.map((l) => l.content.id));
        setSearchResults(items.filter((c: ContentResult) => !linkedIds.has(c.id)));
        setSearching(false);
      })
      .catch(() => setSearching(false));
  };

  const handleAttach = async (contentId: number) => {
    try {
      await api.post(`/services/${id}/content-links`, {
        content_id: contentId,
        sort_order: contentLinks.length,
        relation_type: attachRelationType,
      });
      showToast("success", "محتوا با موفقیت متصل شد.");
      setSearchResults((prev) => prev.filter((c) => c.id !== contentId));
      fetchContentLinks();
    } catch (err) {
      showToast("error", getErrorMessage(err));
    }
  };

  const handleDetach = async (linkId: number) => {
    try {
      await api.delete(`/services/${id}/content-links/${linkId}`);
      showToast("success", "اتصال محتوا حذف شد.");
      fetchContentLinks();
    } catch (err) {
      showToast("error", getErrorMessage(err));
    }
  };

  const handleRelationTypeChange = async (link: ContentLink, newType: string) => {
    try {
      await api.put(`/services/${id}/content-links/${link.id}`, {
        relation_type: newType,
      });
      setContentLinks((prev) =>
        prev.map((l) => (l.id === link.id ? { ...l, relation_type: newType } : l))
      );
    } catch (err) {
      showToast("error", getErrorMessage(err));
    }
  };

  const moveLink = async (index: number, direction: "up" | "down") => {
    const newLinks = [...contentLinks];
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newLinks.length) return;
    [newLinks[index], newLinks[targetIndex]] = [newLinks[targetIndex], newLinks[index]];
    setContentLinks(newLinks);
    try {
      await api.post(
        `/services/${id}/content-links/reorder`,
        {
          links: newLinks.map((l, i) => ({ id: l.id, sort_order: i })),
        }
      );
    } catch (err) {
      showToast("error", getErrorMessage(err));
      fetchContentLinks();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      const payload = {
        ...form,
        uses: form.uses
          ? form.uses.split("\n").map((line) => line.trim()).filter(Boolean)
          : null,
        link: form.link || null,
        published_at: form.published_at || null,
        access_mode: form.access_mode || null,
      };

      if (id === "new") {
        await api.post("/services", payload);
        showToast("success", "سرویس با موفقیت ایجاد شد.");
      } else {
        await api.put(`/services/${id}`, payload);
        showToast("success", "سرویس با موفقیت به‌روزرسانی شد.");
      }
      router.push("/dashboard/services");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const generateSlug = () => {
    // Simple slug generation - in production you might want to use a library
    const slug = form.title
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06FF]+/g, "-")
      .replace(/^-+|-+$/g, "");
    setForm({ ...form, slug });
  };

  if (loading) {
    return <div className="p-8 text-gray-400">در حال بارگذاری...</div>;
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">
            {id === "new" ? "ایجاد سرویس جدید" : "ویرایش سرویس"}
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm">
            {id === "new" ? "اطلاعات سرویس را وارد کنید" : form.title}
          </p>
        </div>
        <Link
          href="/dashboard/services"
          className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg text-sm"
        >
          بازگشت به لیست
        </Link>
      </div>

      {error && (
        <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 space-y-5"
      >
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            عنوان *
          </label>
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            placeholder="عنوان سرویس"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            عنوان انگلیسی
          </label>
          <input
            type="text"
            dir="ltr"
            value={form.en_title}
            onChange={(e) => setForm({ ...form, en_title: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            placeholder="ENGLISH SUBTITLE"
          />
          <p className="text-xs text-gray-400 mt-1">
            زیرعنوان انگلیسی که زیر عنوان فارسی در کارت سرویس نمایش داده می‌شود
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            نامک
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              dir="ltr"
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              placeholder="service-slug"
            />
            <button
              type="button"
              onClick={generateSlug}
              className="px-3 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg text-sm hover:bg-gray-200 dark:hover:bg-gray-600"
            >
              تولید خودکار
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            دسته‌بندی *
          </label>
          <select
            required
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
          >
            {categoryOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            توضیحات
          </label>
          <textarea
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            placeholder="توضیحات سرویس..."
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            توضیحات کامل
          </label>
          <textarea
            rows={6}
            value={form.details}
            onChange={(e) => setForm({ ...form, details: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            placeholder="توضیحات کامل سرویس (نمایش در مودال سایت)"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            فیلتر نمایش
          </label>
          <select
            value={form.filter}
            onChange={(e) => setForm({ ...form, filter: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
          >
            {filterOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            لینک سرویس
          </label>
          <input
            type="text"
            dir="ltr"
            value={form.link}
            onChange={(e) => setForm({ ...form, link: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            placeholder="https://..."
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            موارد استفاده
          </label>
          <textarea
            rows={4}
            value={form.uses}
            onChange={(e) => setForm({ ...form, uses: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            placeholder="هر خط یک مورد استفاده"
          />
          <p className="text-xs text-gray-400 mt-1">
            هر خط را به‌عنوان یک مورد استفاده ثبت کنید.
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            آیکون
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={form.icon}
              onChange={(e) => setForm({ ...form, icon: e.target.value })}
              className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              placeholder="نام آیکون یا ایموجی"
            />
            <button
              type="button"
              onClick={() => setIconPickerOpen(true)}
              className="px-3 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg text-sm hover:bg-gray-200 dark:hover:bg-gray-600 flex items-center gap-2"
            >
              <Search className="w-4 h-4" />
              انتخاب آیکون
            </button>
          </div>
          <p className="text-xs text-gray-400 mt-1">
            می‌توانید از نام آیکون‌های Lucide یا ایموجی استفاده کنید
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) =>
                  setForm({ ...form, is_active: e.target.checked })
                }
                className="w-4 h-4"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">
                فعال
              </span>
            </label>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              ترتیب نمایش
            </label>
            <input
              type="number"
              min="0"
              value={form.sort_order}
              onChange={(e) =>
                setForm({ ...form, sort_order: parseInt(e.target.value) || 0 })
              }
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_published}
                onChange={(e) =>
                  setForm({ ...form, is_published: e.target.checked })
                }
                className="w-4 h-4"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">
                منتشر شده (نمایش عمومی)
              </span>
            </label>
            <p className="text-xs text-gray-400 mt-1">
              در صورت غیرفعال بودن، سرویس در سایت با وضعیت «به زودی»/«پابلیک نیست» نمایش داده می‌شود.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              تاریخ انتشار (زمان‌بندی)
            </label>
            <input
              type="date"
              dir="ltr"
              value={form.published_at}
              onChange={(e) =>
                setForm({ ...form, published_at: e.target.value })
              }
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            />
            <p className="text-xs text-gray-400 mt-1">
              در صورت انتشارنیافتن، این تاریخ در سایت به‌عنوان «تاریخ انتشار» نمایش داده می‌شود.
            </p>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            حالت دسترسی
          </label>
          <select
            value={form.access_mode}
            onChange={(e) => setForm({ ...form, access_mode: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
          >
            <option value="">بدون تعیین</option>
            <option value="public">عمومی (public)</option>
            <option value="private">پابلیک نیست (private)</option>
            <option value="coming_soon">به زودی (coming_soon)</option>
          </select>
          <p className="text-xs text-gray-400 mt-1">
            برای نمایش وضعیت «پابلیک نیست» یا «به زودی» در سایت استفاده می‌شود.
          </p>
        </div>

        <div className="flex gap-3 pt-4">
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? "در حال ذخیره..." : "ذخیره"}
          </button>
          <Link
            href="/dashboard/services"
            className="px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg text-sm hover:bg-gray-200 dark:hover:bg-gray-600"
          >
            انصراف
          </Link>
        </div>
      </form>

      {/* Content Links Management Panel */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">محتوای مرتبط</h2>
          <button
            onClick={() => setAttachOpen(!attachOpen)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            <Plus size={16} />
            افزودن محتوا
          </button>
        </div>

        {attachOpen && (
          <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 space-y-3 border border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-3">
              <select
                value={attachRelationType}
                onChange={(e) => setAttachRelationType(e.target.value)}
                className="px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {relationTypeOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="relative">
              <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (e.target.value.length >= 2) {
                    handleSearch(e.target.value);
                  } else {
                    setSearchResults([]);
                  }
                }}
                placeholder="جستجوی محتوا برای افزودن..."
                className="w-full pr-10 pl-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            {searching && (
              <p className="text-sm text-gray-500">در حال جستجو...</p>
            )}
            {searchResults.length > 0 && (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {searchResults.map((result) => (
                  <div
                    key={result.id}
                    className="flex items-center justify-between p-2 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-600"
                  >
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{result.title}</p>
                      <p className="text-xs text-gray-500">{result.status === "published" ? "منتشر شده" : result.status}</p>
                    </div>
                    <button
                      onClick={() => handleAttach(result.id)}
                      className="px-3 py-1 bg-green-600 text-white rounded text-xs font-medium hover:bg-green-700 transition-colors"
                    >
                      افزودن
                    </button>
                  </div>
                ))}
              </div>
            )}
            {searchQuery.length >= 2 && !searching && searchResults.length === 0 && (
              <p className="text-sm text-gray-500">محتوایی یافت نشد یا همگی متصل هستند.</p>
            )}
          </div>
        )}

        {linksLoading ? (
          <p className="text-sm text-gray-500 text-center py-4">در حال بارگذاری...</p>
        ) : contentLinks.length === 0 ? (
          <p className="text-sm text-gray-500 text-center py-4">هیچ محتوای مرتبطی اضافه نشده است.</p>
        ) : (
          <div className="space-y-2">
            {contentLinks.map((link, index) => (
              <div
                key={link.id}
                className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="flex flex-col gap-0.5">
                    <button
                      onClick={() => moveLink(index, "up")}
                      disabled={index === 0}
                      className="p-0.5 text-gray-400 hover:text-gray-600 disabled:opacity-30 disabled:cursor-not-allowed"
                      title="انتقال به بالا"
                    >
                      <ChevronUp size={14} />
                    </button>
                    <button
                      onClick={() => moveLink(index, "down")}
                      disabled={index === contentLinks.length - 1}
                      className="p-0.5 text-gray-400 hover:text-gray-600 disabled:opacity-30 disabled:cursor-not-allowed"
                      title="انتقال به پایین"
                    >
                      <ChevronDown size={14} />
                    </button>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      {link.content.title}
                    </p>
                    <p className="text-xs text-gray-500 truncate">/{link.content.slug}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={link.relation_type}
                    onChange={(e) => handleRelationTypeChange(link, e.target.value)}
                    className="px-2 py-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded text-xs focus:ring-1 focus:ring-blue-500"
                  >
                    {relationTypeOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => handleDetach(link.id)}
                    className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                    title="حذف ارتباط"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <IconPickerModal
        open={iconPickerOpen}
        onClose={() => setIconPickerOpen(false)}
        onSelect={(iconName) => {
          setForm({ ...form, icon: iconName });
          setIconPickerOpen(false);
        }}
        currentIcon={form.icon}
      />
    </div>
  );
}