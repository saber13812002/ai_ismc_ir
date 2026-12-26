"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import api from "@/lib/api";
import { getErrorMessage } from "@/lib/api-error";
import TextEditor from "@/components/TextEditor";
import CoverImageUploader from "@/components/CoverImageUploader";
import AttachmentUploader from "@/components/AttachmentUploader";
import SerpPreview from "@/components/SerpPreview";
import SeoAnalyzer from "@/components/SeoAnalyzer";
import TagInput from "@/components/TagInput";
import { useAuth } from "@/lib/auth-context";
import { getSiteOrigin } from "@/lib/media-url";
import { ExternalLink } from "lucide-react";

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
  const [attachments, setAttachments] = useState<any[]>([]);
  const [pulse, setPulse] = useState<Record<string, boolean>>({
    short_read_at: false,
    deep_read_at: false,
    audio_at: false,
    featured_at: false,
  });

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
  });

  useEffect(() => {
    Promise.all([
      api.get(`/contents/${id}`),
      api.get("/categories", { params: { per_page: 100 } }),
    ]).then(([contentRes, catRes]) => {
      const content = contentRes.data.data ?? contentRes.data;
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      await api.put(`/contents/${id}`, {
        ...form,
        ...pulse,
        category_id: form.category_id || null,
      });
      router.push("/dashboard/contents");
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
        <h1 className="text-2xl font-bold text-gray-800">ویرایش محتوا</h1>
        <p className="text-gray-500 mt-1 text-sm">ویرایش {form.title}</p>
      </div>

      {form.rejection_reason && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm font-medium text-red-800 mb-1">دلیل رد:</p>
          <p className="text-sm text-red-700">{form.rejection_reason}</p>
        </div>
      )}

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}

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
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">نامک</label>
          <input
            type="text"
            dir="ltr"
            value={form.slug}
            onChange={(e) => setForm({ ...form, slug: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
          />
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
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">کلیدواژه‌ها</label>
              <TagInput
                selected={form.tags}
                onChange={(ids) => setForm({ ...form, tags: ids })}
              />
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
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                توضیحات متا (Meta Description)
              </label>
              <textarea
                rows={2}
                maxLength={200}
                value={form.meta_description}
                onChange={(e) => setForm({ ...form, meta_description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="خلاصه‌ای برای نمایش در نتایج جستجو"
              />
              <p className="text-xs text-gray-400 mt-1">{form.meta_description.length} / 200</p>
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
            href={`${getSiteOrigin()}/articles/${form.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium inline-flex items-center gap-2"
          >
            <ExternalLink className="w-4 h-4" />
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
    </div>
  );
}
