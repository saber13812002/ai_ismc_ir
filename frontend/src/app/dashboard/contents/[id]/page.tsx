"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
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
import { getSiteOrigin } from "@/lib/media-url";
import { showToast } from "@/components/Toast";
import { ExternalLink, Eye, Upload, X, Wand2 } from "lucide-react";
import { useAiReview } from "@/hooks/useAiReview";
import AiReviewPanel from "@/components/AiReviewPanel";

interface Category { id: number; name: string; }
interface Tag { id: number; name: string; }
interface Content {
  id: number;
  title: string;
  slug: string;
  body: string;
  excerpt: string;
  type: string;
  status: string;
  category_id?: number | null;
  category?: { id: number; name: string } | null;
  rejection_reason: string | null;
  cover_image: string | null;
  meta_title?: string | null;
  meta_description?: string | null;
  og_image?: string | null;
  canonical_url?: string | null;
  short_read_at?: string | null;
  deep_read_at?: string | null;
  audio_at?: string | null;
  featured_at?: string | null;
  audio_file_path?: string | null;
  has_audio?: boolean;
  tags: { id: number; name: string }[];
}

/** گزینه‌های تیک باکس «نبض امروز» — صفحهٔ اصلی سایت */
const pulseOptions: { field: "short_read_at" | "deep_read_at" | "audio_at" | "featured_at"; label: string; hint: string }[] = [
  { field: "short_read_at", label: "کوتاه‌خوان ☕", hint: "پست کوتاهِ زیر ۴ دقیقه" },
  { field: "deep_read_at", label: "روایت عمیق 📖", hint: "پست بلندِ بالای ۵ دقیقه" },
  { field: "audio_at", label: "شنیدنی 🎧", hint: "پادکست و محتواهای صوتی" },
  { field: "featured_at", label: "پیشنهاد روز ✦", hint: "انتخاب ویژهٔ تحریریه" },
];

const statusLabels: Record<string, string> = {
  "پیش‌نویس": "پیش‌نویس",
  "در انتظار بررسی": "در انتظار بررسی",
  "منتشر شده": "منتشر شده",
  "رد شده": "رد شده",
};

export default function EditContentPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const { hasRole } = useAuth();
  const isAdmin = hasRole("admin");

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [validationErrors, setValidationErrors] = useState<ValidationErrors | null>(null);
  const [attachments, setAttachments] = useState<any[]>([]);
  const [slugSuggestion, setSlugSuggestion] = useState<string>("");
  const [showSlugSuggestion, setShowSlugSuggestion] = useState(false);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioUploading, setAudioUploading] = useState(false);
  const [isDailyPick, setIsDailyPick] = useState(false);
  const [pulse, setPulse] = useState<Record<string, boolean>>({
    short_read_at: false,
    deep_read_at: false,
    audio_at: false,
    featured_at: false,
  });

  const [showAiReview, setShowAiReview] = useState(false);
  const aiReview = useAiReview();
  const [allTags, setAllTags] = useState<{ id: number; name: string }[]>([]);

  const [form, setForm] = useState({
    title: "",
    slug: "",
    body: "",
    excerpt: "",
    type: "مقاله",
    status: "پیش‌نویس",
    category_id: "",
    tags: [] as number[],
    rejection_reason: null as string | null,
    cover_image: null as string | null,
    meta_title: "",
    meta_description: "",
    og_image: "",
    canonical_url: "",
    audio_file_path: null as string | null,
    has_audio: false,
  });

  useEffect(() => {
    Promise.all([
      api.get(`/contents/${id}`),
      api.get("/categories", { params: { per_page: 100 } }),
    ]).then(([contentRes, catRes]) => {
      const content = contentRes.data.data ?? contentRes.data;
      // Fetch all tags for AI review name-to-id mapping
      api.get("/tags", { params: { per_page: 200 } }).then((tagRes) => {
        setAllTags(tagRes.data.data || []);
      });
      setForm({
        title: content.title,
        slug: content.slug,
        body: content.body,
        excerpt: content.excerpt || "",
        type: content.type,
        status: content.status,
        category_id: (content.category?.id ?? content.category_id)?.toString() || "",
        tags: content.tags?.map((t: Tag) => t.id) || [],
        rejection_reason: content.rejection_reason,
        cover_image: content.cover_image || null,
        meta_title: content.meta_title || "",
        meta_description: content.meta_description || "",
        og_image: content.og_image || "",
        canonical_url: content.canonical_url || "",
        audio_file_path: content.audio_file_path || null,
        has_audio: content.has_audio || false,
      });
      setPulse({
        short_read_at: !!content.short_read_at,
        deep_read_at: !!content.deep_read_at,
        audio_at: !!content.audio_at,
        featured_at: !!content.featured_at,
      });
      setCategories(catRes.data.data);
      setAttachments(content.attachments || []);
      setLoading(false);
    });
  }, [id]);

  const handleSuggestSlug = async () => {
    if (!form.title.trim()) {
      showToast("error", "لطفاً ابتدا عنوان را وارد کنید");
      return;
    }

    try {
      const response = await api.get("/contents/suggest-slug", {
        params: { title: form.title }
      });
      setSlugSuggestion(response.data.slug);
      setShowSlugSuggestion(true);
    } catch (err) {
      showToast("error", getErrorMessage(err));
    }
  };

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
    const newTagIds: number[] = [];
    for (const name of tagNames) {
      const existing = allTags.find((t) => t.name === name);
      if (existing) {
        newTagIds.push(existing.id);
      } else {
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
    setSaving(true);
    setError("");
    setValidationErrors(null);

    try {
      await api.put(`/contents/${id}`, {
        ...form,
        ...pulse,
        category_id: form.category_id || null,
      });
      router.push("/dashboard/contents");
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
      setSaving(false);
    }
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

  const handleAudioUpload = async () => {
    if (!audioFile) return;
    
    setAudioUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', audioFile);
      
      const response = await api.post('/uploads/audio', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      setForm({
        ...form,
        audio_file_path: response.data.path,
        has_audio: true,
      });
      
      // Automatically set audio_at to now
      setPulse({ ...pulse, audio_at: true });
      showToast("success", "فایل صوتی با موفقیت آپلود شد");
      setAudioFile(null);
    } catch (err) {
      showToast("error", getErrorMessage(err));
    } finally {
      setAudioUploading(false);
    }
  };

  const handleAudioRemove = async () => {
    try {
      setForm({
        ...form,
        audio_file_path: null,
        has_audio: false,
      });
      
      // Remove audio_at
      setPulse({ ...pulse, audio_at: false });
      showToast("success", "فایل صوتی حذف شد");
    } catch (err) {
      showToast("error", getErrorMessage(err));
    }
  };

  const handleSetDailyPick = async () => {
    try {
      await api.post(`/contents/${id}/daily-pick`);
      setIsDailyPick(true);
      showToast("success", "محتوا به عنوان پیشنهاد روز انتخاب شد");
    } catch (err) {
      showToast("error", getErrorMessage(err));
    }
  };

  const handlePulseChange = (field: string, checked: boolean) => {
    // Mutual exclusivity: short_read_at and deep_read_at cannot both be set
    if ((field === 'short_read_at' || field === 'deep_read_at') && checked) {
      const otherField = field === 'short_read_at' ? 'deep_read_at' : 'short_read_at';
      setPulse({
        ...pulse,
        [field]: true,
        [otherField]: false,
      });
    } else {
      setPulse({ ...pulse, [field]: checked });
    }
  };

  if (loading) return <div className="p-8 text-gray-400">در حال بارگذاری...</div>;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">ویرایش محتوا</h1>
        <p className="text-gray-500 mt-1 text-sm">ویرایش {form.title}</p>
      </div>

      {form.rejection_reason && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm font-medium text-red-800 mb-1">دلیل رد:</p>
          <p className="text-sm text-red-700">{form.rejection_reason}</p>
        </div>
      )}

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
          <label className="block text-sm font-medium text-gray-700 mb-1.5">نامک</label>
          <div className="flex gap-2">
            <input
              type="text"
              dir="ltr"
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="button"
              onClick={handleSuggestSlug}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 transition-colors"
            >
              پیشنهاد اسلاگ
            </button>
          </div>
          {showSlugSuggestion && slugSuggestion && (
            <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-800 mb-2">نامک پیشنهادی: <span dir="ltr" className="font-mono">{slugSuggestion}</span></p>
              <button
                type="button"
                onClick={() => {
                  setForm({ ...form, slug: slugSuggestion });
                  setShowSlugSuggestion(false);
                }}
                className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 transition-colors"
              >
                استفاده از این نامک
              </button>
            </div>
          )}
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
              <option value="در انتظار بررسی">در انتظار بررسی</option>
              <option value="منتشر شده">منتشر شده</option>
              <option value="رد شده">رد شده</option>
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
            <label className="block text-sm font-medium text-gray-700 mb-1.5">خلاصه</label>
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
            <div className="space-y-2">
              {/* Mutual exclusivity note for short_read and deep_read */}
              <div className="p-2 bg-amber-50 border border-amber-200 rounded text-xs text-amber-800">
                انتخاب یکی از این دو گزینه
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {pulseOptions.map((opt) => (
                  <label
                    key={opt.field}
                    className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                      pulse[opt.field]
                        ? "border-blue-400 bg-blue-100/60 dark:bg-blue-900/30"
                        : "border-gray-200 dark:border-gray-700 hover:border-blue-300"
                    } ${opt.field === 'audio_at' && !form.has_audio ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={pulse[opt.field]}
                      onChange={(e) => handlePulseChange(opt.field, e.target.checked)}
                      disabled={opt.field === 'audio_at' && !form.has_audio}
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
            </div>
          </fieldset>
        )}

        {/* MP3 Upload Section */}
        {form.type !== 'صفحه' && (
          <div className="border border-gray-200 rounded-lg p-4 space-y-3">
            <label className="block text-sm font-medium text-gray-700">فایل صوتی (MP3)</label>
            
            {form.audio_file_path ? (
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-sm text-gray-600">
                  {form.audio_file_path.split('/').pop()}
                </span>
                <button
                  type="button"
                  onClick={handleAudioRemove}
                  className="px-3 py-1 text-red-600 hover:text-red-700 text-sm flex items-center gap-1"
                >
                  <X className="w-4 h-4" />
                  حذف فایل صوتی
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <input
                  type="file"
                  accept=".mp3"
                  onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
                  className="flex-1 text-sm"
                />
                <button
                  type="button"
                  onClick={handleAudioUpload}
                  disabled={!audioFile || audioUploading}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
                >
                  <Upload className="w-4 h-4" />
                  {audioUploading ? 'در حال آپلود...' : 'آپلود'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Daily Pick Section */}
        {form.type !== 'صفحه' && (
          <div className="border border-purple-200 rounded-lg p-4 bg-purple-50/50">
            <div className="flex items-center justify-between">
              <div>
                <label className="block text-sm font-medium text-purple-800 mb-1">
                  پیشنهاد روز ✦
                </label>
                <p className="text-xs text-purple-600">
                  این محتوا را به عنوان پیشنهاد روز برای امروز انتخاب کنید
                </p>
              </div>
              <button
                type="button"
                onClick={handleSetDailyPick}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isDailyPick
                    ? 'bg-purple-600 text-white cursor-default'
                    : 'bg-purple-100 text-purple-700 hover:bg-purple-200'
                }`}
              >
                {isDailyPick ? '✓ انتخاب شده' : 'انتخاب به عنوان پیشنهاد روز'}
              </button>
            </div>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">محتوای متن *</label>
          <TextEditor
            value={form.body}
            onChange={(val) => setForm({ ...form, body: val })}
            placeholder="متن محتوا را وارد کنید..."
          />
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

        <AttachmentUploader
          contentId={parseInt(id)}
          attachments={attachments}
          onUpdate={setAttachments}
        />

        <div className="flex gap-3 flex-wrap">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm font-medium"
          >
            {saving ? "در حال ذخیره..." : "به‌روزرسانی"}
          </button>
          <a
            href={`${getSiteOrigin()}/articles/${form.slug}?preview=true`}
            target="_blank"
            rel="noopener noreferrer"
            className={`px-6 py-2 text-white rounded-lg text-sm font-medium inline-flex items-center gap-2 ${
              form.slug
                ? "bg-green-600 hover:bg-green-700"
                : "bg-gray-400 cursor-not-allowed"
            }`}
            onClick={(e) => {
              if (!form.slug) {
                e.preventDefault();
                showToast("error", "برای پیش‌نمایش، ابتدا محتوا را ذخیره کنید.");
              }
            }}
          >
            <Eye className="w-4 h-4" />
            پیش‌نمایش
          </a>
          <button
            type="button"
            onClick={() => router.push("/dashboard/contents")}
            className="px-6 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm"
          >
            بازگشت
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
