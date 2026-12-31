"use client";

import { useState } from "react";
import { AiReviewResult } from "@/hooks/useAiReview";
import { showToast } from "@/components/Toast";
import {
  Check,
  Copy,
  Lightbulb,
  Tag,
  X,
  Table,
  Mail,
  Wand2,
  Type,
  FileText,
} from "lucide-react";

interface AiReviewPanelProps {
  isOpen: boolean;
  onClose: () => void;
  result: AiReviewResult | null;
  loading: boolean;
  error: string | null;
  onApplyExcerpt: (excerpt: string) => void;
  onApplySlug: (slug: string) => void;
  onApplyCleanedHtml: (html: string) => void;
  onAddTags: (tags: string[]) => void;
  onRemoveTags: (tags: string[]) => void;
  currentTags: string[];
}

export default function AiReviewPanel({
  isOpen,
  onClose,
  result,
  loading,
  error,
  onApplyExcerpt,
  onApplySlug,
  onApplyCleanedHtml,
  onAddTags,
  onRemoveTags,
  currentTags,
}: AiReviewPanelProps) {
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedIrrelevantTags, setSelectedIrrelevantTags] = useState<string[]>([]);
  const [copiedNewsletter, setCopiedNewsletter] = useState(false);

  if (!isOpen) return null;

  const handleCopyNewsletter = async () => {
    if (!result?.newsletter_draft) return;
    const text = `موضوع: ${result.newsletter_draft.subject}\n\n${result.newsletter_draft.body}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedNewsletter(true);
      setTimeout(() => setCopiedNewsletter(false), 2000);
      showToast("success", "پیش‌نویس ایمیل کپی شد");
    } catch (err) {
      showToast("error", "خطا در کپی متن");
    }
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const toggleIrrelevantTag = (tag: string) => {
    setSelectedIrrelevantTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleAddSelectedTags = () => {
    if (selectedTags.length === 0) return;
    onAddTags(selectedTags);
    setSelectedTags([]);
  };

  const handleRemoveSelectedTags = () => {
    if (selectedIrrelevantTags.length === 0) return;
    onRemoveTags(selectedIrrelevantTags);
    setSelectedIrrelevantTags([]);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wand2 className="w-5 h-5 text-purple-600" />
            <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">
              دستیار بررسی هوش مصنوعی
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading && (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
              <p className="mt-4 text-gray-600 dark:text-gray-400">
                در حال بررسی محتوا با هوش مصنوعی...
              </p>
            </div>
          )}

          {error && (
            <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
              <p className="text-red-700 dark:text-red-300">{error}</p>
            </div>
          )}

          {!loading && !error && result && (
            <>
              {/* 1. Hints */}
              <section>
                <div className="flex items-center gap-2 mb-3">
                  <Lightbulb className="w-5 h-5 text-yellow-500" />
                  <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100">
                    هینت و بازخورد به نویسنده
                  </h3>
                </div>
                <ul className="space-y-2">
                  {result.hints.map((hint, idx) => (
                    <li
                      key={idx}
                      className="p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg text-sm text-gray-700 dark:text-gray-300"
                    >
                      {hint}
                    </li>
                  ))}
                </ul>
              </section>

              {/* 2. Suggested Tags */}
              <section>
                <div className="flex items-center gap-2 mb-3">
                  <Tag className="w-5 h-5 text-blue-500" />
                  <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100">
                    تگ‌های پیشنهادی
                  </h3>
                </div>
                {result.suggested_tags.length > 0 ? (
                  <>
                    <div className="flex flex-wrap gap-2 mb-3">
                      {result.suggested_tags.map((tag, idx) => (
                        <button
                          key={idx}
                          onClick={() => toggleTag(tag.name)}
                          className={`px-3 py-1.5 rounded-full text-sm transition-colors ${
                            selectedTags.includes(tag.name)
                              ? "bg-blue-600 text-white"
                              : "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 hover:bg-blue-200"
                          }`}
                        >
                          {tag.name}
                        </button>
                      ))}
                    </div>
                    {selectedTags.length > 0 && (
                      <button
                        onClick={handleAddSelectedTags}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 transition-colors"
                      >
                        افزودن {selectedTags.length} تگ انتخابی
                      </button>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-gray-500">تگ جدیدی پیشنهاد نشد.</p>
                )}
              </section>

              {/* 3. Irrelevant Tags */}
              <section>
                <div className="flex items-center gap-2 mb-3">
                  <X className="w-5 h-5 text-red-500" />
                  <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100">
                    تگ‌های نامرتبط (پیشنهاد حذف)
                  </h3>
                </div>
                {result.irrelevant_tags.length > 0 ? (
                  <>
                    <div className="flex flex-wrap gap-2 mb-3">
                      {result.irrelevant_tags.map((tag, idx) => (
                        <button
                          key={idx}
                          onClick={() => toggleIrrelevantTag(tag)}
                          className={`px-3 py-1.5 rounded-full text-sm transition-colors ${
                            selectedIrrelevantTags.includes(tag)
                              ? "bg-red-600 text-white"
                              : "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 hover:bg-red-200"
                          }`}
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                    {selectedIrrelevantTags.length > 0 && (
                      <button
                        onClick={handleRemoveSelectedTags}
                        className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700 transition-colors"
                      >
                        حذف {selectedIrrelevantTags.length} تگ نامرتبط
                      </button>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-gray-500">تگ نامرتبطی شناسایی نشد.</p>
                )}
              </section>

              {/* 4. Slug Suggestion */}
              <section>
                <div className="flex items-center gap-2 mb-3">
                  <Type className="w-5 h-5 text-green-500" />
                  <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100">
                    اسلاگ پیشنهادی
                  </h3>
                </div>
                {result.slug_suggestion ? (
                  <div className="flex items-center gap-3">
                    <code className="flex-1 px-3 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg text-sm font-mono text-gray-800 dark:text-gray-200">
                      {result.slug_suggestion}
                    </code>
                    <button
                      onClick={() => {
                        onApplySlug(result.slug_suggestion!);
                        showToast("success", "اسلاگ اعمال شد");
                      }}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700 transition-colors"
                    >
                      اعمال اسلاگ
                    </button>
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">اسلاگ جدیدی پیشنهاد نشد.</p>
                )}
              </section>

              {/* 5. Excerpt */}
              <section>
                <div className="flex items-center gap-2 mb-3">
                  <FileText className="w-5 h-5 text-indigo-500" />
                  <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100">
                    خلاصه پیشنهادی
                  </h3>
                </div>
                {result.excerpt ? (
                  <div className="space-y-3">
                    <p className="p-3 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800 rounded-lg text-sm text-gray-700 dark:text-gray-300">
                      {result.excerpt}
                    </p>
                    <button
                      onClick={() => {
                        onApplyExcerpt(result.excerpt);
                        showToast("success", "خلاصه اعمال شد");
                      }}
                      className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700 transition-colors"
                    >
                      استفاده از این خلاصه
                    </button>
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">خلاصه‌ای تولید نشد.</p>
                )}
              </section>

              {/* 6. Table Suggestion */}
              {result.table_suggestion && (
                <section>
                  <div className="flex items-center gap-2 mb-3">
                    <Table className="w-5 h-5 text-orange-500" />
                    <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100">
                      جدول پیشنهادی: {result.table_suggestion.title}
                    </h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                      <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                          {result.table_suggestion.columns.map((col, idx) => (
                            <th
                              key={idx}
                              className="px-4 py-2 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider"
                            >
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {result.table_suggestion.rows.map((row, rIdx) => (
                          <tr key={rIdx}>
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className="px-4 py-2 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300"
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {/* 7. Cleaned HTML */}
              <section>
                <div className="flex items-center gap-2 mb-3">
                  <Wand2 className="w-5 h-5 text-pink-500" />
                  <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100">
                    پاک‌سازی پس‌زمینه سفید
                  </h3>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  پس‌زمینه‌های سفید مزاحم از بدنه محتوا حذف شده‌اند تا با تم تیره/روشن یکدست باشد.
                </p>
                <button
                  onClick={() => {
                    onApplyCleanedHtml(result.cleaned_html);
                    showToast("success", "پاک‌سازی اعمال شد");
                  }}
                  className="px-4 py-2 bg-pink-600 text-white rounded-lg text-sm hover:bg-pink-700 transition-colors"
                >
                  اعمال پاک‌سازی
                </button>
              </section>

              {/* 8. Newsletter Draft */}
              {result.newsletter_draft && (
                <section>
                  <div className="flex items-center gap-2 mb-3">
                    <Mail className="w-5 h-5 text-cyan-500" />
                    <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100">
                      پیش‌نویس ایمیل خبرنامه
                    </h3>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        موضوع:
                      </label>
                      <p className="p-2 bg-cyan-50 dark:bg-cyan-900/20 border border-cyan-200 dark:border-cyan-800 rounded-lg text-sm text-gray-700 dark:text-gray-300">
                        {result.newsletter_draft.subject}
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        متن:
                      </label>
                      <p className="p-3 bg-cyan-50 dark:bg-cyan-900/20 border border-cyan-200 dark:border-cyan-800 rounded-lg text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                        {result.newsletter_draft.body}
                      </p>
                    </div>
                    <button
                      onClick={handleCopyNewsletter}
                      className="px-4 py-2 bg-cyan-600 text-white rounded-lg text-sm hover:bg-cyan-700 transition-colors flex items-center gap-2"
                    >
                      {copiedNewsletter ? (
                        <>
                          <Check className="w-4 h-4" />
                          کپی شد
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          کپی پیش‌نویس
                        </>
                      )}
                    </button>
                  </div>
                </section>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-lg text-sm hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
          >
            بستن
          </button>
        </div>
      </div>
    </div>
  );
}