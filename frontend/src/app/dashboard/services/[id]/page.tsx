"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import api from "@/lib/api";
import { getErrorMessage } from "@/lib/api-error";
import { showToast } from "@/components/Toast";
import IconPickerModal from "@/components/IconPickerModal";
import { Search } from "lucide-react";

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
  }, [id, router]);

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