"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import { getErrorMessage } from "@/lib/api-error";
import { showToast } from "@/components/Toast";
import {
  Smile,
  Lightbulb,
  BookOpen,
  Loader2,
  Search,
  TrendingUp,
  BarChart3,
} from "lucide-react";

interface ReactionBreakdown {
  thoughtful: number;
  inspiring: number;
  informative: number;
}

interface ArticleReactions {
  id: number;
  title: string;
  slug: string;
  published_at: string;
  reactions_count: number;
  breakdown: ReactionBreakdown;
}

interface OverallStats {
  total: number;
  thoughtful: number;
  inspiring: number;
  informative: number;
}

interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export default function ArticleReactionsPage() {
  const [articles, setArticles] = useState<ArticleReactions[]>([]);
  const [overall, setOverall] = useState<OverallStats | null>(null);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("reactions_count");
  const [sortDir, setSortDir] = useState("desc");
  const [currentPage, setCurrentPage] = useState(1);

  const fetchStats = async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      params.set("sort_by", sortBy);
      params.set("sort_dir", sortDir);
      params.set("page", String(page));

      const res = await api.get(`/article-reactions/stats?${params.toString()}`);
      setArticles(res.data.data?.data || []);
      setOverall(res.data.overall || null);
      setMeta(res.data.data || null);
    } catch (err) {
      showToast("error", getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats(currentPage);
  }, [currentPage, search, sortBy, sortDir]);

  const getTotalForArticle = (breakdown: ReactionBreakdown) => {
    return breakdown.thoughtful + breakdown.inspiring + breakdown.informative;
  };

  const getPercentage = (count: number, total: number) => {
    if (total === 0) return 0;
    return Math.round((count / total) * 100);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <BarChart3 className="w-8 h-8 text-purple-600" />
        <div>
          <h1 className="text-2xl font-bold">آمار واکنش‌های مقالات</h1>
          <p className="text-sm text-gray-500">
            نمایش آمار واکنش‌های خوانندگان به مقالات منتشرشده
          </p>
        </div>
      </div>

      {/* Overall Stats */}
      {overall && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow">
            <div className="flex items-center gap-3">
              <TrendingUp className="w-8 h-8 text-blue-600" />
              <div>
                <p className="text-sm text-gray-500">کل واکنش‌ها</p>
                <p className="text-2xl font-bold">{overall.total}</p>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow">
            <div className="flex items-center gap-3">
              <Lightbulb className="w-8 h-8 text-yellow-600" />
              <div>
                <p className="text-sm text-gray-500">تأمل‌برانگیز</p>
                <p className="text-2xl font-bold">{overall.thoughtful}</p>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow">
            <div className="flex items-center gap-3">
              <Smile className="w-8 h-8 text-green-600" />
              <div>
                <p className="text-sm text-gray-500">الهام‌بخش</p>
                <p className="text-2xl font-bold">{overall.inspiring}</p>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow">
            <div className="flex items-center gap-3">
              <BookOpen className="w-8 h-8 text-purple-600" />
              <div>
                <p className="text-sm text-gray-500">آگاهی‌بخش</p>
                <p className="text-2xl font-bold">{overall.informative}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[200px] relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="جستجو در عنوان مقاله..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pr-10 pl-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
        >
          <option value="reactions_count">بیشترین واکنش</option>
          <option value="title">عنوان</option>
          <option value="published_at">جدیدترین</option>
        </select>
        <select
          value={sortDir}
          onChange={(e) => setSortDir(e.target.value)}
          className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
        >
          <option value="desc">نزولی</option>
          <option value="asc">صعودی</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          </div>
        ) : articles.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <BarChart3 className="w-12 h-12 mx-auto mb-3 text-gray-400" />
            <p>هیچ مقاله‌ای یافت نشد</p>
          </div>
        ) : (
          <>
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-4 py-3 text-right text-sm font-medium">عنوان مقاله</th>
                  <th className="px-4 py-3 text-right text-sm font-medium">تاریخ انتشار</th>
                  <th className="px-4 py-3 text-right text-sm font-medium">کل واکنش‌ها</th>
                  <th className="px-4 py-3 text-right text-sm font-medium">تأمل‌برانگیز</th>
                  <th className="px-4 py-3 text-right text-sm font-medium">الهام‌بخش</th>
                  <th className="px-4 py-3 text-right text-sm font-medium">آگاهی‌بخش</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {articles.map((article) => {
                  const total = getTotalForArticle(article.breakdown);
                  return (
                    <tr key={article.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-4 py-3">
                        <a
                          href={`/contents/${article.id}`}
                          className="text-blue-600 hover:text-blue-700 hover:underline"
                        >
                          {article.title}
                        </a>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-500">
                        {article.published_at
                          ? new Date(article.published_at).toLocaleDateString("fa-IR")
                          : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                          {article.reactions_count}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Lightbulb className="w-4 h-4 text-yellow-600" />
                          <span className="text-sm">{article.breakdown.thoughtful}</span>
                          <span className="text-xs text-gray-400">
                            ({getPercentage(article.breakdown.thoughtful, total)}%)
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Smile className="w-4 h-4 text-green-600" />
                          <span className="text-sm">{article.breakdown.inspiring}</span>
                          <span className="text-xs text-gray-400">
                            ({getPercentage(article.breakdown.inspiring, total)}%)
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <BookOpen className="w-4 h-4 text-purple-600" />
                          <span className="text-sm">{article.breakdown.informative}</span>
                          <span className="text-xs text-gray-400">
                            ({getPercentage(article.breakdown.informative, total)}%)
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Pagination */}
            {meta && meta.last_page > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 text-sm border rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                >
                  قبلی
                </button>
                <span className="text-sm text-gray-500">
                  صفحه {meta.current_page} از {meta.last_page}
                </span>
                <button
                  onClick={() => setCurrentPage((p) => Math.min(meta.last_page, p + 1))}
                  disabled={currentPage === meta.last_page}
                  className="px-4 py-2 text-sm border rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                >
                  بعدی
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}