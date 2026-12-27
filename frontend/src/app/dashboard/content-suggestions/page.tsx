"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import api from "@/lib/api";
import { getErrorMessage } from "@/lib/api-error";

interface Suggestion {
  id: number;
  content: {
    id: number;
    title: string;
    slug: string;
    category?: { id: number; name: string } | null;
  } | null;
  type: "related_article" | "suggested_tag";
  suggested_type: "content" | "tag";
  suggested: {
    id: number;
    title?: string;
    slug?: string;
    name?: string;
    cover_image?: string;
    category?: { id: number; name: string; slug: string };
  } | null;
  confidence: number | null;
  status: "pending" | "approved" | "rejected";
  created_at: string;
}

export default function ContentSuggestionsPage() {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [filterType, setFilterType] = useState<string>("");
  const [filterStatus, setFilterStatus] = useState<string>("pending");
  const [processing, setProcessing] = useState<number | null>(null);

  useEffect(() => {
    fetchSuggestions();
  }, [filterType, filterStatus]);

  const fetchSuggestions = async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (filterType) params.type = filterType;
      if (filterStatus) params.status = filterStatus;

      const res = await api.get("/content-suggestions", { params });
      setSuggestions(res.data.data ?? []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id: number) => {
    setProcessing(id);
    try {
      await api.post(`/content-suggestions/${id}/approve`);
      setSuccess("پیشنهاد با موفقیت تأیید شد.");
      fetchSuggestions();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setProcessing(null);
    }
  };

  const handleReject = async (id: number) => {
    setProcessing(id);
    try {
      await api.post(`/content-suggestions/${id}/reject`);
      setSuccess("پیشنهاد با موفقیت رد شد.");
      fetchSuggestions();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setProcessing(null);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("آیا از حذف این پیشنهاد مطمئن هستید؟")) return;

    setProcessing(id);
    try {
      await api.delete(`/content-suggestions/${id}`);
      setSuccess("پیشنهاد با موفقیت حذف شد.");
      fetchSuggestions();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setProcessing(null);
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case "related_article":
        return "مقاله مرتبط";
      case "suggested_tag":
        return "برچسب پیشنهادی";
      default:
        return type;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "approved":
        return (
          <span className="px-2 py-0.5 text-xs bg-green-100 dark:bg-green-800 text-green-700 dark:text-green-200 rounded-full">
            تأیید شده
          </span>
        );
      case "rejected":
        return (
          <span className="px-2 py-0.5 text-xs bg-red-100 dark:bg-red-800 text-red-700 dark:text-red-200 rounded-full">
            رد شده
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 text-xs bg-yellow-100 dark:bg-yellow-800 text-yellow-700 dark:text-yellow-200 rounded-full">
            در انتظار
          </span>
        );
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/4"></div>
          <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-6">
        پیشنهادهای محتوا
      </h1>

      {error && (
        <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-300">
          {error}
          <button onClick={() => setError("")} className="mr-2 text-red-500">×</button>
        </div>
      )}

      {success && (
        <div className="mb-4 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg text-green-700 dark:text-green-300">
          {success}
          <button onClick={() => setSuccess("")} className="mr-2 text-green-500">×</button>
        </div>
      )}

      {/* Filters */}
      <div className="mb-6 flex flex-wrap gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            نوع پیشنهاد
          </label>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100"
          >
            <option value="">همه</option>
            <option value="related_article">مقالات مرتبط</option>
            <option value="suggested_tag">برچسب‌های پیشنهادی</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            وضعیت
          </label>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100"
          >
            <option value="">همه</option>
            <option value="pending">در انتظار</option>
            <option value="approved">تأیید شده</option>
            <option value="rejected">رد شده</option>
          </select>
        </div>
      </div>

      {/* Suggestions List */}
      {suggestions.length === 0 ? (
        <div className="p-8 text-center bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
          <p className="text-gray-500 dark:text-gray-400">
            هیچ پیشنهادی یافت نشد.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {suggestions.map((suggestion) => (
            <div
              key={suggestion.id}
              className="p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    {getStatusBadge(suggestion.status)}
                    <span className="px-2 py-0.5 text-xs bg-blue-100 dark:bg-blue-800 text-blue-700 dark:text-blue-200 rounded-full">
                      {getTypeLabel(suggestion.type)}
                    </span>
                    {suggestion.confidence && (
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        اطمینان: {suggestion.confidence}%
                      </span>
                    )}
                  </div>

                  {suggestion.content && (
                    <div className="mb-2">
                      <p className="text-sm text-gray-500 dark:text-gray-400">برای محتوا:</p>
                      <Link
                        href={`/dashboard/contents/${suggestion.content.id}`}
                        className="text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        {suggestion.content.title}
                      </Link>
                      {suggestion.content.category && (
                        <span className="mr-2 text-xs text-gray-400">
                          ({suggestion.content.category.name})
                        </span>
                      )}
                    </div>
                  )}

                  {suggestion.suggested && (
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400">پیشنهاد:</p>
                      {suggestion.suggested_type === "content" ? (
                        <div className="flex items-center gap-2">
                          {suggestion.suggested.cover_image && (
                            <img
                              src={suggestion.suggested.cover_image}
                              alt=""
                              className="w-12 h-8 object-cover rounded"
                            />
                          )}
                          <div>
                            {suggestion.suggested.title && (
                              <a
                                href={`/articles/${suggestion.suggested.slug}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 dark:text-blue-400 hover:underline"
                              >
                                {suggestion.suggested.title}
                              </a>
                            )}
                            {suggestion.suggested.category && (
                              <span className="mr-2 text-xs text-gray-400">
                                ({suggestion.suggested.category.name})
                              </span>
                            )}
                          </div>
                        </div>
                      ) : (
                        <span className="inline-flex items-center px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-sm">
                          {suggestion.suggested.name}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {suggestion.status === "pending" && (
                  <div className="flex items-center gap-2 ml-4">
                    <button
                      onClick={() => handleApprove(suggestion.id)}
                      disabled={processing === suggestion.id}
                      className="px-3 py-1.5 text-sm bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 transition-colors"
                    >
                      تأیید
                    </button>
                    <button
                      onClick={() => handleReject(suggestion.id)}
                      disabled={processing === suggestion.id}
                      className="px-3 py-1.5 text-sm bg-yellow-600 text-white rounded hover:bg-yellow-700 disabled:opacity-50 transition-colors"
                    >
                      رد
                    </button>
                    <button
                      onClick={() => handleDelete(suggestion.id)}
                      disabled={processing === suggestion.id}
                      className="px-3 py-1.5 text-sm bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50 transition-colors"
                    >
                      حذف
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-2 text-xs text-gray-400">
                {new Date(suggestion.created_at).toLocaleString("fa-IR")}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}