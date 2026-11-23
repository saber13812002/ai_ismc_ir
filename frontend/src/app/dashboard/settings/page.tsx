"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import { getErrorMessage } from "@/lib/api-error";
import CoverImageUploader from "@/components/CoverImageUploader";

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [categories, setCategories] = useState<Array<{ id: number; name: string }>>([]);

  const [form, setForm] = useState({
    site_name: "",
    logo: null as string | null,
    default_cover_image: null as string | null,
    description: "",
    keywords: "",
    footer_text: "",
    hero_content: {
      title: "",
      subtitle: "",
      button_label: "",
      button_url: "",
      lead_category_id: "" as string | number,
      secondary_category_id: "" as string | number,
      pulse_title: "",
      pulse_tag: "",
    },
    featured_category_ids: [] as number[],
  });

  useEffect(() => {
    Promise.all([api.get("/settings"), api.get("/categories", { params: { per_page: 100 } })])
      .then(([res, categoriesResponse]) => {
        const s = res.data.data ?? res.data;
        setCategories(categoriesResponse.data.data ?? []);
        setForm({
          site_name: s.site_name || "",
          logo: s.logo || null,
          default_cover_image: s.default_cover_image || null,
          description: s.description || "",
          keywords: s.keywords || "",
          footer_text: s.footer_text || "",
          hero_content: {
            title: s.hero_content?.title || "",
            subtitle: s.hero_content?.subtitle || "",
            button_label: s.hero_content?.button_label || "",
            button_url: s.hero_content?.button_url || "",
            lead_category_id: s.hero_content?.lead_category_id || "",
            secondary_category_id: s.hero_content?.secondary_category_id || "",
            pulse_title: s.hero_content?.pulse_title || "",
            pulse_tag: s.hero_content?.pulse_tag || "",
          },
          featured_category_ids: s.featured_category_ids || [],
        });
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await api.put("/settings", form);
      setSuccess("تنظیمات با موفقیت ذخیره شد.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-8 text-gray-400">در حال بارگذاری...</div>;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">تنظیمات سایت</h1>
        <p className="text-gray-500 mt-1 text-sm">مدیریت نام، لوگو و تصویر پیش‌فرض سایت</p>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}
      {success && (
        <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">نام سایت *</label>
          <input
            type="text"
            required
            value={form.site_name}
            onChange={(e) => setForm({ ...form, site_name: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <fieldset className="border-t border-gray-100 pt-6 space-y-4">
          <div>
            <legend className="text-base font-bold text-gray-800">صفحهٔ اصلی</legend>
            <p className="mt-1 text-xs text-gray-400">متن Hero و دسته‌هایی که به‌صورت کارت ویژه نمایش داده می‌شوند.</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">تیتر Hero</label>
            <input value={form.hero_content.title} onChange={(e) => setForm({ ...form, hero_content: { ...form.hero_content, title: e.target.value } })} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">زیرعنوان Hero</label>
            <textarea rows={2} value={form.hero_content.subtitle} onChange={(e) => setForm({ ...form, hero_content: { ...form.hero_content, subtitle: e.target.value } })} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="block text-sm font-medium text-gray-700 mb-1.5">متن دکمه</label><input value={form.hero_content.button_label} onChange={(e) => setForm({ ...form, hero_content: { ...form.hero_content, button_label: e.target.value } })} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500" /></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1.5">لینک دکمه</label><input dir="ltr" value={form.hero_content.button_url} onChange={(e) => setForm({ ...form, hero_content: { ...form.hero_content, button_url: e.target.value } })} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500" placeholder="/categories" /></div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">تیتر باکس «نبض امروز»</label>
              <input value={form.hero_content.pulse_title} onChange={(e) => setForm({ ...form, hero_content: { ...form.hero_content, pulse_title: e.target.value } })} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500" placeholder="نبض امروز مرکز مدیریت" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">برچسب باکس «نبض امروز»</label>
              <input dir="ltr" value={form.hero_content.pulse_tag} onChange={(e) => setForm({ ...form, hero_content: { ...form.hero_content, pulse_tag: e.target.value } })} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500" placeholder="#انتخاب_آگاهانه" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">دسته‌بندی مقاله اصلی (لید بزرگ سمت راست)</label>
              <select
                value={form.hero_content.lead_category_id}
                onChange={(e) => setForm({ ...form, hero_content: { ...form.hero_content, lead_category_id: e.target.value } })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">— جدیدترین مقالات (پیش‌فرض) —</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">دسته‌بندی مقالات مکمل (ستون سمت چپ)</label>
              <select
                value={form.hero_content.secondary_category_id}
                onChange={(e) => setForm({ ...form, hero_content: { ...form.hero_content, secondary_category_id: e.target.value } })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">— جدیدترین مقالات (پیش‌فرض) —</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">دسته‌های ویژه</label>
            <select multiple value={form.featured_category_ids.map(String)} onChange={(e) => setForm({ ...form, featured_category_ids: Array.from(e.currentTarget.selectedOptions, (option) => Number(option.value)) })} className="w-full min-h-36 px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500">
              {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
            <p className="mt-1 text-xs text-gray-400">با نگه‌داشتن Ctrl/Cmd می‌توانید چند دسته را انتخاب کنید.</p>
          </div>
        </fieldset>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">لوگوی سایت</label>
          <CoverImageUploader
            value={form.logo}
            onChange={(url) => setForm({ ...form, logo: url })}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            تصویر پیش‌فرض محتوا
          </label>
          <p className="text-xs text-gray-400 mb-2">
            برای محتواهایی که تصویر کاور ندارند در سایت عمومی نمایش داده می‌شود.
          </p>
          <CoverImageUploader
            value={form.default_cover_image}
            onChange={(url) => setForm({ ...form, default_cover_image: url })}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">توضیحات سایت</label>
          <textarea
            rows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">کلیدواژه‌های سایت</label>
          <input
            type="text"
            value={form.keywords}
            onChange={(e) => setForm({ ...form, keywords: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="با کاما جدا کنید"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">متن فوتر</label>
          <input
            type="text"
            value={form.footer_text}
            onChange={(e) => setForm({ ...form, footer_text: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm font-medium"
          >
            {saving ? "در حال ذخیره..." : "ذخیره تنظیمات"}
          </button>
        </div>
      </form>
    </div>
  );
}
