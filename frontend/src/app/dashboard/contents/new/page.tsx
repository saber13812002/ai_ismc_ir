"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { getErrorMessage } from "@/lib/api-error";
import TextEditor from "@/components/TextEditor";
import CoverImageUploader from "@/components/CoverImageUploader";
import AttachmentUploader from "@/components/AttachmentUploader";
import SerpPreview from "@/components/SerpPreview";
import SeoAnalyzer from "@/components/SeoAnalyzer";
import TagInput from "@/components/TagInput";
import { useAuth } from "@/lib/auth-context";

interface Category {
  id: number;
  name: string;
}
interface Tag {
  id: number;
  name: string;
}

export default function NewContentPage() {
  const router = useRouter();
  const { hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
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

  useEffect(() => {
    api.get("/categories", { params: { per_page: 100 } }).then((res) => {
      setCategories(res.data.data);
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const data = {
        ...form,
        category_id: form.category_id || null,
      };
      const res = await api.post("/contents", data);
      if (!createdContentId) {
        setCreatedContentId(res.data.data.id);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleFinish = () => {
    router.push("/dashboard/contents");
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">محتوای جدید</h1>
        <p className="text-gray-500 mt-1 text-sm">ایجاد مقاله یا صفحه جدید</p>
      </div>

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
          <label className="block text-sm font-medium text-gray-700 mb-1.5">نامک (اختیاری)</label>
          <input
            type="text"
            dir="ltr"
            value={form.slug}
            onChange={(e) => setForm({ ...form, slug: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="خودی ساخته می‌شود"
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
            <label className="block text-sm font-medium text-gray-700 mb-1.5">خلاصه (اختیاری)</label>
            <textarea
              rows={2}
              value={form.excerpt}
              onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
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
    </div>
  );
}
