"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { getErrorMessage } from "@/lib/api-error";
import { getValidationErrors, getFieldError, ValidationErrors } from "@/lib/validation-error";
import TextEditor from "@/components/TextEditor";
import CoverImageUploader from "@/components/CoverImageUploader";
import AttachmentUploader from "@/components/AttachmentUploader";
import SerpPreview from "@/components/SerpPreview";
import SeoAnalyzer from "@/components/SeoAnalyzer";
import TagInput from "@/components/TagInput";
import { FormErrorBanner, FieldError } from "@/components/FormErrorBanner";
import { useAuth } from "@/lib/auth-context";
import { useAiReview } from "@/hooks/useAiReview";
import AiReviewPanel from "@/components/AiReviewPanel";
import { Wand2 } from "lucide-react";

interface Category {
  id: number;
  name: string;
}
interface Tag {
  id: number;
  name: string;
}

/** گزینه‌های تیک باکس «نبض امروز» — صفحهٔ اصلی سایت */
const pulseOptions: { field: "short_read_at" | "deep_read_at" | "audio_at" | "featured_at"; label: string; hint: string }[] = [
  { field: "short_read_at", label: "کوتاه‌خوان ☕", hint: "پست کوتاهِ زیر ۴ دقیقه" },
  { field: "deep_read_at", label: "روایت عمیق 📖", hint: "پست بلندِ بالای ۵ دقیقه" },
  { field: "audio_at", label: "شنیدنی 🎧", hint: "پادکست و محتواهای صوتی" },
  { field: "featured_at", label: "پیشنهاد روز ✦", hint: "انتخاب ویژهٔ تحریریه" },
];

export default function NewContentPage() {
  const router = useRouter();
  const { hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [validationErrors, setValidationErrors] = useState<ValidationErrors | null>(null);
  const [createdContentId, setCreatedContentId] = useState<number | null>(null);
  const [attachments, setAttachments] = useState<any[]>([]);

  const [form, setForm] = useState({
    title: "",
    slug: "",
    body: "",
    excerpt: "",
    type: "مقاله",
    status: "پیش‌نویس",
    category_id: "",
    tags: [] as number[],
    cover_image: null as string | null,
    meta_title: "",
    meta_description: "",
    og_image: "",
    canonical_url: "",
  });

  const [pulse, setPulse] = useState<Record<string, boolean>>({
    short_read_at: false,
    deep_read_at: false,
    audio_at: false,
    featured_at: false,
  });

  const [showAiReview, setShowAiReview] = useState(false);
  const aiReview = useAiReview();
  const [allTags, setAllTags] = useState<{ id: number; name: string }[]>([]);

  useEffect(() => {
    api.get("/categories", { params: { per_page: 100 } }).then((res) => {
      setCategories(res.data.data);
    });
    api.get("/tags", { params: { per_page: 200 } }).then((res) => {
      setAllTags(res.data.data || []);
    });
  }, []);

  const handleAiReview = async () => {
    try {
      const currentTagNames = form.tags
        .map((id) => allTags.find((t) => t.id === id)?.name)
        .filter(Boolean) as string[];

      await aiReview.reviewContent({
        title: form.title,
        body: form.body,
        excerpt: form.excerpt,
        slug: form.slug,
        status: form.status,
        type: form.type,
        current_tags: currentTagNames,
      });
      setShowAiReview(true);
    } catch (err) {
      // Error handled by hook
    }
  };

  const handleApplyExcerpt = (excerpt: string) => {
    setForm({ ...form, excerpt: excerpt.slice(0, 500) });
  };

  const handleApplySlug = (slug: string) => {
    setForm({ ...form, slug });
  };

  const handleApplyCleanedHtml = (html: string) => {
    setForm({ ...form, body: html });
  };

  const handleAddTags = async (tagNames: string[]) => {
    // Add new tags or link existing ones
    const newTagIds: number[] = [];
    for (const name of tagNames) {
      const existing = allTags.find((t) => t.name === name);
      if (existing) {
        newTagIds.push(existing.id);
      } else {
        // Create new tag
        try {
          const res = await api.post("/tags", { name });
          const newTag = res.data.data;
          setAllTags((prev) => [...prev, newTag]);
          newTagIds.push(newTag.id);
        } catch (err) {
          console.error("Failed to create tag:", name, err);
        }
      }
    }
    setForm({ ...form, tags: [...new Set([...form.tags, ...newTagIds])] });
  };

  const handleRemoveTags = (tagNames: string[]) => {
    const tagIdsToRemove = tagNames
      .map((name) => allTags.find((t) => t.name === name)?.id)
      .filter(Boolean) as number[];
    setForm({
      ...form,
      tags: form.tags.filter((id) => !tagIdsToRemove.includes(id)),
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setValidationErrors(null);

    try {
      const data = {
        ...form,
        ...pulse,
        category_id: form.category_id || null,
      };
      const res = await api.post("/contents", data);
      if (!createdContentId) {
        setCreatedContentId(res.data.data.id);
      }
    } catch (err) {
      // Try to extract structured validation errors (422)
      const errors = getValidationErrors(err);
      if (errors) {
        setValidationErrors(errors);
        setError(""); // Clear generic error if we have field-specific errors
      } else {
        setError(getErrorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFinish = () => {
    router.push("/dashboard/contents");
  };

  // Helper for character counter with two-level warnings
  const getCharCounterColor = (length: number, maxLimit: number, seoOptimal?: number): string => {
    if (seoOptimal && length > seoOptimal && length <= maxLimit) {
      return "text-yellow-600"; // SEO warning (yellow)
    }
    if (length > maxLimit) {
      return "text-red-600"; // Hard error (red)
    }
    return "text-gray-400"; // Normal (gray)
  };

  const getCharCounterText = (length: number, maxLimit: number, seoOptimal?: number): string => {
    if (seoOptimal && length > seoOptimal && length <= maxLimit) {
      return `${length} / ${maxLimit} (خارج از حد بهینه SEO)`;
    }
    return `${length} / ${maxLimit}`;
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">محتوای جدید</h1>
        <p className="text-gray-500 mt-1 text-sm">ایجاد مقاله یا صفحه جدید</p>
      </div>

      {/* Error summary banner at top of form */}
      <FormErrorBanner errors={validationErrors} onClose={() => setValidationErrors(null)} />

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}

      <div className="flex justify-end mb-4">
        <button
          type="button"
          onClick={handleAiReview}
          disabled={!aiReview.available || aiReview.loading || !form.title || !form.body}
          title={!aiReview.available ? aiReview.reason || "سرویس در دسترس نیست" : "بررسی محتوا با هوش مصنوعی"}
          className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
        >
          <Wand2 className="w-4 h-4" />
          {aiReview.loading ? "در حال بررسی..." : "بررسی با هوش مصنوعی"}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">عنوان *</label>
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
          />
          <p className={`text-xs mt-1 ${getCharCounterColor(form.title.length, 255)}`}>
            {getCharCounterText(form.title.length, 255)}
          </p>
          <FieldError error={getFieldError(validationErrors, "title")} />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">نامک (اختیاری)</label>
          <input
            type="text"
            dir="ltr"
            value={form.slug}
            onChange={(e) => setForm({ ...form, slug: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="خودی ساخته می‌شود"
          />
          <FieldError error={getFieldError(validationErrors, "slug")} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">نوع</label>
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="مقاله">مقاله</option>
              <option value="صفحه">صفحه</option>
              <option value="خبر">خبر</option>
            </select>
            {form.type === 'صفحه' && (
              <p className="text-xs text-gray-500 mt-1.5">
                صفحه‌های اختصاصی در فهرست‌های عمومی نمایش داده نمی‌شوند و آدرس مستقل
                <span dir="ltr"> /page/{form.slug || 'نامک'}</span> را دارند.
              </p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">وضعیت</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="پیش‌نویس">پیش‌نویس</option>
              <option value="در انتظار بررسی">ارسال برای بررسی</option>
              {isAdmin && <option value="منتشر شده">انتشار مستقیم</option>}
            </select>
          </div>
        </div>

        {/* دسته‌بندی و کلیدواژه فقط برای مقاله و خبر */}
        {form.type !== 'صفحه' && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">دسته‌بندی</label>
              <select
                value={form.category_id}
                onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">بدون دسته</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <FieldError error={getFieldError(validationErrors, "category_id")} />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">کلیدواژه‌ها</label>
              <TagInput
                selected={form.tags}
                onChange={(ids) => setForm({ ...form, tags: ids })}
              />
              <FieldError error={getFieldError(validationErrors, "tags")} />
            </div>
          </>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">تصویر کاور</label>
          <CoverImageUploader
            value={form.cover_image}
            onChange={(url) => setForm({ ...form, cover_image: url })}
          />
        </div>

        {/* خلاصه فقط برای مقاله و خبر */}
        {form.type !== 'صفحه' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">خلاصه (اختیاری)</label>
            <textarea
              rows={2}
              value={form.excerpt}
              onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className={`text-xs mt-1 ${getCharCounterColor(form.excerpt.length, 500)}`}>
              {getCharCounterText(form.excerpt.length, 500)}
            </p>
            <FieldError error={getFieldError(validationErrors, "excerpt")} />
          </div>
        )}

        {/* باکس نبض امروز — انتخاب تب‌های صفحهٔ اصلی */}
        {form.type !== 'صفحه' && (
          <fieldset className="border border-blue-100 dark:border-blue-900 rounded-lg p-4 bg-blue-50/50 dark:bg-blue-950/20 space-y-3">
            <legend className="px-2 text-sm font-bold text-blue-800 dark:text-blue-300">
              ✦ نبض امروز (باکس صفحهٔ اصلی)
            </legend>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              هر پست می‌تواند عضو یکی یا چند تب باشد. در هر تب، پستی که <em>آخرین بار</em> تیک خورده
              و ذخیره شده نمایش داده می‌شود (زمان ذخیره به‌عنوان timestamp ثبت می‌شود).
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {pulseOptions.map((opt) => (
                <label
                  key={opt.field}
                  className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                    pulse[opt.field]
                      ? "border-blue-400 bg-blue-100/60 dark:bg-blue-900/30"
                      : "border-gray-200 dark:border-gray-700 hover:border-blue-300"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={pulse[opt.field]}
                    onChange={(e) => setPulse({ ...pulse, [opt.field]: e.target.checked })}
                    className="mt-0.5 w-4 h-4 text-blue-600 rounded border-gray-300"
                  />
                  <span>
                    <span className="block text-sm font-medium text-gray-800 dark:text-gray-200">
                      {opt.label}
                    </span>
                    <span className="block text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      {opt.hint}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">محتوای متن *</label>
          <TextEditor
            value={form.body}
            onChange={(val) => setForm({ ...form, body: val })}
            placeholder="متن محتوا را وارد کنید..."
          />
          {!form.body || form.body === "<p><br></p>" ? (
            <input type="hidden" name="body-dummy" required />
          ) : null}
          <FieldError error={getFieldError(validationErrors, "body")} />
          {!form.body || form.body === "<p><br></p>" ? (
            <p className="text-xs text-red-500 mt-1">وارد کردن متن محتوا الزامی است.</p>
          ) : null}
        </div>

        {/* تنظیمات SEO */}
        <details className="border border-gray-200 rounded-lg overflow-hidden">
          <summary className="px-4 py-3 cursor-pointer text-sm font-medium text-gray-700 hover:bg-gray-50 select-none">
            تنظیمات SEO (اختیاری)
          </summary>
          <div className="p-4 space-y-4 border-t border-gray-100 bg-gray-50/50">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                عنوان متا (Meta Title)
              </label>
              <input
                type="text"
                value={form.meta_title}
                onChange={(e) => setForm({ ...form, meta_title: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="در صورت خالی بودن، عنوان محتوا استفاده می‌شود"
              />
              <p className={`text-xs mt-1 ${getCharCounterColor(form.meta_title.length, 255, 60)}`}>
                {getCharCounterText(form.meta_title.length, 255, 60)}
              </p>
              <FieldError error={getFieldError(validationErrors, "meta_title")} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                توضیحات متا (Meta Description)
              </label>
              <textarea
                rows={2}
                value={form.meta_description}
                onChange={(e) => setForm({ ...form, meta_description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="خلاصه‌ای برای نمایش در نتایج جستجو"
              />
              <p className={`text-xs mt-1 ${getCharCounterColor(form.meta_description.length, 500, 160)}`}>
                {getCharCounterText(form.meta_description.length, 500, 160)}
              </p>
              <FieldError error={getFieldError(validationErrors, "meta_description")} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                تصویر Open Graph (og:image)
              </label>
              <input
                type="text"
                dir="ltr"
                value={form.og_image}
                onChange={(e) => setForm({ ...form, og_image: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="https://... (پیش‌فرض: تصویر کاور)"
              />
              <FieldError error={getFieldError(validationErrors, "og_image")} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                آدرس Canonical
              </label>
              <input
                type="text"
                dir="ltr"
                value={form.canonical_url}
                onChange={(e) => setForm({ ...form, canonical_url: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="https://..."
              />
              <FieldError error={getFieldError(validationErrors, "canonical_url")} />
            </div>
          </div>
        </details>

        {/* پیش‌نمایش زنده SERP */}
        <SerpPreview
          title={form.meta_title || form.title}
          description={form.meta_description || form.excerpt || ''}
          slug={form.slug}
          siteName="shahrbano.com"
        />

        {/* تحلیلگر SEO */}
        <SeoAnalyzer
          title={form.title}
          metaTitle={form.meta_title}
          metaDescription={form.meta_description}
          excerpt={form.excerpt}
          body={form.body}
        />

        {/* پیوست‌ها — فقط بعد از ساخت محتوا نمایش داده می‌شود */}
        {createdContentId && (
          <AttachmentUploader
            contentId={createdContentId}
            attachments={attachments}
            onUpdate={setAttachments}
          />
        )}
        {!createdContentId && (
          <p className="text-xs text-gray-400 dark:text-gray-500">
            💡 پیوست‌ها بعد از ذخیره محتوا قابل آپلود خواهند بود.
          </p>
        )}

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm font-medium"
          >
            {loading ? "در حال ذخیره..." : createdContentId ? "بروزرسانی" : "ذخیره"}
          </button>
          {createdContentId && (
            <button
              type="button"
              onClick={handleFinish}
              className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium"
            >
              {attachments.length > 0 ? `اتمام (${attachments.length} پیوست)` : "اتمام"}
            </button>
          )}
          <button
            type="button"
            onClick={() => router.push("/dashboard/contents")}
            className="px-6 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm"
          >
            انصراف
          </button>
        </div>
      </form>

      <AiReviewPanel
        isOpen={showAiReview}
        onClose={() => setShowAiReview(false)}
        result={aiReview.result}
        loading={aiReview.loading}
        error={aiReview.error}
        onApplyExcerpt={handleApplyExcerpt}
        onApplySlug={handleApplySlug}
        onApplyCleanedHtml={handleApplyCleanedHtml}
        onAddTags={handleAddTags}
        onRemoveTags={handleRemoveTags}
        currentTags={form.tags.map((id) => allTags.find((t) => t.id === id)?.name || "").filter(Boolean)}
      />
    </div>
  );
}
