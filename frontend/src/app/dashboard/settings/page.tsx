"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import { getErrorMessage } from "@/lib/api-error";
import { useAuth } from "@/lib/auth-context";
import CoverImageUploader from "@/components/CoverImageUploader";
import TextEditor from "@/components/TextEditor";
import { toRelativeMediaUrl } from "@/lib/media-url";

export default function SettingsPage() {
  const { hasRole } = useAuth();
  const isSuperAdmin = hasRole("مدیر");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [categories, setCategories] = useState<Array<{ id: number; name: string }>>([]);

  const [form, setForm] = useState<{
    site_name: string;
    logo: string | null;
    default_cover_image: string | null;
    description: string;
    keywords: string;
    footer_text: string;
    hero_content: {
      title: string;
      subtitle: string;
      button_label: string;
      button_url: string;
      lead_category_id: string | number | null;
      secondary_category_id: string | number | null;
      pulse_title: string;
      pulse_tag: string;
    };
    featured_category_ids: number[];
    custom_css?: string | null;
    custom_js?: string | null;
    services_title: string;
    services_subtitle: string;
    services_icon: string | null;
    services_body: string;
    ai_moderation_enabled: boolean;
    ai_moderation_master_prompt: string;
  }>({
    site_name: "",
    logo: null,
    default_cover_image: null,
    description: "",
    keywords: "",
    footer_text: "",
    hero_content: {
      title: "",
      subtitle: "",
      button_label: "",
      button_url: "",
      lead_category_id: "",
      secondary_category_id: "",
      pulse_title: "",
      pulse_tag: "",
    },
    featured_category_ids: [],
    custom_css: "",
    custom_js: "",
    services_title: "",
    services_subtitle: "",
    services_icon: null,
    services_body: "",
    ai_moderation_enabled: false,
    ai_moderation_master_prompt: "",
  });

  useEffect(() => {
    Promise.all([api.get("/settings"), api.get("/categories", { params: { per_page: 100 } })])
      .then(([res, categoriesResponse]) => {
        const s = res.data.data ?? res.data;
        setCategories(categoriesResponse.data.data ?? []);
        setForm({
          site_name: s.site_name || "",
          logo: s.logo ? toRelativeMediaUrl(s.logo) : null,
          default_cover_image: s.default_cover_image ? toRelativeMediaUrl(s.default_cover_image) : null,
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
          custom_css: s.custom_css || "",
          custom_js: s.custom_js || "",
          services_title: s.services_title || "",
          services_subtitle: s.services_subtitle || "",
          services_icon: s.services_icon ? toRelativeMediaUrl(s.services_icon) : null,
          services_body: s.services_body || "",
          ai_moderation_enabled: Boolean(s.ai_moderation_enabled),
          ai_moderation_master_prompt: s.ai_moderation_master_prompt || "",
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
      const payload = { ...form };
      // مقادیر خالی یا فقط whitespace را قبل از ارسال تمیز می‌کنیم
      if (isSuperAdmin) {
        payload.custom_css = (form.custom_css ?? "").trim() === "" ? null : form.custom_css;
        payload.custom_js = (form.custom_js ?? "").trim() === "" ? null : form.custom_js;
      } else {
        delete payload.custom_css;
        delete payload.custom_js;
      }
      // تبدیل category IDهای خالی به null تا با validation بک‌اند سازگار باشند
      if (payload.hero_content) {
        if (payload.hero_content.lead_category_id === "" || payload.hero_content.lead_category_id === null) {
          payload.hero_content.lead_category_id = null;
        }
        if (payload.hero_content.secondary_category_id === "" || payload.hero_content.secondary_category_id === null) {
          payload.hero_content.secondary_category_id = null;
        }
      }
      await api.put("/settings", payload);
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
                value={form.hero_content.lead_category_id ?? ""}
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
                value={form.hero_content.secondary_category_id ?? ""}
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

        <fieldset className="border-t border-gray-100 pt-6 space-y-4">
          <div>
            <legend className="text-base font-bold text-gray-800">تنظیمات صفحه خدمات</legend>
            <p className="mt-1 text-xs text-gray-400">عنوان، زیرعنوان، آیکون و متن کامل صفحه «خدمات» در سایت عمومی.</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">عنوان خدمات</label>
            <input
              value={form.services_title}
              onChange={(e) => setForm({ ...form, services_title: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="خدمات هوش مصنوعی"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">زیرعنوان / توضیح</label>
            <textarea
              rows={2}
              value={form.services_subtitle}
              onChange={(e) => setForm({ ...form, services_subtitle: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="مجموعه‌ای از خدمات هوش مصنوعی برای کسب‌وکار شما"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">آیکون صفحه خدمات</label>
            <p className="text-xs text-gray-400 mb-2">تصویر یا آیکونی که در بالای صفحه خدمات نمایش داده می‌شود.</p>
            <CoverImageUploader
              value={form.services_icon}
              onChange={(url) => setForm({ ...form, services_icon: url })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">متن صفحه خدمات</label>
            <p className="text-xs text-gray-400 mb-2">محتوای کامل صفحه خدمات (HTML).</p>
            <TextEditor
              value={form.services_body}
              onChange={(value) => setForm({ ...form, services_body: value })}
              placeholder="متن کامل صفحه خدمات را اینجا بنویسید..."
            />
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

        <fieldset className="border-t border-gray-100 pt-6 space-y-4">
          <div>
            <legend className="text-base font-bold text-gray-800">تنظیمات بررسی هوشمند کامنت‌ها</legend>
            <p className="mt-1 text-xs text-gray-400">
              با فعال‌سازی این بخش، دیدگاه‌های کاربران به‌صورت خودکار توسط هوش مصنوعی بررسی می‌شوند.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="ai_moderation_enabled"
              checked={form.ai_moderation_enabled}
              onChange={(e) => setForm({ ...form, ai_moderation_enabled: e.target.checked })}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <label htmlFor="ai_moderation_enabled" className="text-sm font-medium text-gray-700">
              فعال‌سازی بررسی هوشمند
            </label>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Master Prompt</label>
            <p className="text-xs text-gray-400 mb-2">
              دستورالعمل سیستمی که به مدل هوش مصنوعی ارسال می‌شود. نحوهٔ ارزیابی دیدگاه‌ها را در این بخش توصیف کنید.
            </p>
            <textarea
              rows={6}
              value={form.ai_moderation_master_prompt}
              onChange={(e) => setForm({ ...form, ai_moderation_master_prompt: e.target.value })}
              placeholder="مثال: شما یک دستیار بررسی دیدگاه هستید. دیدگاه‌های حاوی توهین، تهمت، اطلاعات غلط یا تبلیغات مخرب را رد کنید. دیدگاه‌های سازنده و مفید را تأیید کنید. در غیر این صورت برای بررسی دستی علامت‌گذاری کنید. پاسخ شما باید شامل یکی از کلمات approve، reject یا flag_for_review باشد."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </fieldset>

        {isSuperAdmin && (
          <fieldset className="border-t border-gray-100 pt-6 space-y-4">
            <div>
              <legend className="text-base font-bold text-gray-800">کدهای اختصاصی (فقط سوپرادمین)</legend>
              <p className="mt-1 text-xs text-gray-400">
                این کدها در تمام صفحات سایت عمومی تزریق می‌شوند. کدهای تحلیلی مانند Google Analytics، Microsoft Clarity یا Hotjar را می‌توانید اینجا قرار دهید.
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5" htmlFor="custom_css">Custom CSS</label>
              <textarea
                id="custom_css"
                rows={6}
                dir="ltr"
                spellCheck={false}
                value={form.custom_css ?? ""}
                onChange={(e) => setForm({ ...form, custom_css: e.target.value })}
                placeholder="body { direction: rtl; }"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono text-sm outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="mt-1 text-xs text-gray-400">داخل تگ head، بعد از استایل‌های اصلی سایت رندر می‌شود.</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5" htmlFor="custom_js">Custom JS</label>
              <textarea
                id="custom_js"
                rows={6}
                dir="ltr"
                spellCheck={false}
                value={form.custom_js ?? ""}
                onChange={(e) => setForm({ ...form, custom_js: e.target.value })}
                placeholder="<script async src='https://www.googletagmanager.com/gtag/js?id=G-XXXXXXX'></script>"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono text-sm outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="mt-1 text-xs text-gray-400">
                به‌صورت خام (raw HTML) انتهای body رندر می‌شود — مناسب Google Analytics، Microsoft Clarity، Hotjar و اسکریپت‌های مشابه.
              </p>
            </div>
          </fieldset>
        )}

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
