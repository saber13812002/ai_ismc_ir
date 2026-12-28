"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import { getErrorMessage } from "@/lib/api-error";
import { showToast } from "@/components/Toast";
import { useDialog } from "@/components/DialogProvider";
import {
  MessageSquare,
  Check,
  Trash2,
  CheckCheck,
  XCircle,
  Loader2,
  Search,
  Filter,
  User,
  Mail,
  Clock,
} from "lucide-react";

interface Comment {
  id: number;
  content_id: number;
  name: string;
  email: string | null;
  body: string;
  is_approved: boolean;
  ip_address: string | null;
  created_at: string;
  content?: { title: string; slug: string };
}

interface CommentsMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  pending_count: number;
  approved_count: number;
}

export default function CommentsPage() {
  const [comments, setComments] = useState<Comment[]>([]);
  const [meta, setMeta] = useState<CommentsMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const { confirm } = useDialog();

  useEffect(() => {
    fetchComments();
  }, [statusFilter, page]);

  const fetchComments = async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = { page, per_page: 15 };
      if (statusFilter) params.status = statusFilter;
      if (search) params.search = search;

      const res = await api.get("/comments", { params });
      setComments(res.data.data);
      setMeta(res.data.meta);
    } catch (err) {
      showToast("error", getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchComments();
  };

  const handleApprove = async (id: number) => {
    try {
      await api.post(`/comments/${id}/approve`);
      showToast("success", "کامنت تایید شد.");
      fetchComments();
    } catch (err) {
      showToast("error", getErrorMessage(err));
    }
  };

  const handleReject = async (id: number) => {
    const ok = await confirm({
      title: "حذف کامنت",
      message: "آیا از حذف این کامنت اطمینان دارید؟",
      confirmText: "حذف",
      danger: true,
    });
    if (!ok) return;

    try {
      const res = await api.delete(`/comments/${id}`);
      setComments((prev) => prev.filter((c) => c.id !== id));
      showToast("success", res.data?.message || "کامنت با موفقیت حذف شد.");
      fetchComments();
    } catch (err) {
      showToast("error", getErrorMessage(err));
    }
  };

  const handleApproveAll = async () => {
    if (!meta || meta.pending_count === 0) return;
    const ok = await confirm({
      title: "تایید همه کامنت‌ها",
      message: `آیا ${meta.pending_count} کامنت در انتظار تایید را تایید می‌کنید؟`,
      confirmText: "تایید همه",
    });
    if (!ok) return;

    try {
      const res = await api.post("/comments/approve-all");
      showToast("success", res.data.message);
      fetchComments();
    } catch (err) {
      showToast("error", getErrorMessage(err));
    }
  };

  const handleRejectAll = async () => {
    if (!meta || meta.pending_count === 0) return;
    const ok = await confirm({
      title: "حذف همه کامنت‌های در انتظار",
      message: `آیا ${meta.pending_count} کامنت در انتظار تایید را حذف می‌کنید؟ این عمل غیرقابل بازگشت است.`,
      confirmText: "حذف همه",
      danger: true,
    });
    if (!ok) return;

    try {
      const res = await api.post("/comments/reject-all");
      showToast("success", res.data.message);
      fetchComments();
    } catch (err) {
      showToast("error", getErrorMessage(err));
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("fa-IR", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="space-y-6">
      {/* سربرگ */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
            <MessageSquare className="w-6 h-6 text-blue-600" />
            مدیریت دیدگاه‌ها
          </h1>
          {meta && (
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {meta.total} دیدگاه · {meta.pending_count} در انتظار تایید ·{" "}
              {meta.approved_count} تایید شده
            </p>
          )}
        </div>

        {meta && meta.pending_count > 0 && (
          <div className="flex gap-2">
            <button
              onClick={handleApproveAll}
              className="flex items-center gap-1.5 px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm transition-colors"
            >
              <CheckCheck className="w-4 h-4" />
              تایید همه ({meta.pending_count})
            </button>
            <button
              onClick={handleRejectAll}
              className="flex items-center gap-1.5 px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm transition-colors"
            >
              <XCircle className="w-4 h-4" />
              حذف همه در انتظار
            </button>
          </div>
        )}
      </div>

      {/* فیلتر و جستجو */}
      <div className="flex flex-wrap gap-3">
        <div className="flex items-center gap-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg px-3 py-2">
          <Filter className="w-4 h-4 text-gray-400" />
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="bg-transparent text-sm text-gray-700 dark:text-gray-300 outline-none cursor-pointer"
          >
            <option value="">همه</option>
            <option value="pending">در انتظار تایید</option>
            <option value="approved">تایید شده</option>
          </select>
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg px-3 py-2 flex-1 max-w-sm">
          <Search className="w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو در نام یا متن..."
            className="bg-transparent text-sm text-gray-700 dark:text-gray-300 outline-none flex-1"
          />
          <button type="submit" className="text-xs text-blue-600 dark:text-blue-400 hover:underline">
            جستجو
          </button>
        </form>
      </div>

      {/* لیست کامنت‌ها */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
        </div>
      ) : comments.length === 0 ? (
        <div className="text-center py-12 text-gray-500 dark:text-gray-400">
          دیدگاهی یافت نشد.
        </div>
      ) : (
        <div className="space-y-3">
          {comments.map((comment) => (
            <div
              key={comment.id}
              className={`bg-white dark:bg-gray-900 rounded-xl border p-4 ${
                comment.is_approved
                  ? "border-green-200 dark:border-green-900/30"
                  : "border-yellow-200 dark:border-yellow-900/30"
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2 flex-wrap">
                    <span className="flex items-center gap-1 text-sm font-medium text-gray-800 dark:text-gray-100">
                      <User className="w-3.5 h-3.5 text-gray-400" />
                      {comment.name}
                    </span>
                    {comment.email && (
                      <span className="flex items-center gap-1 text-xs text-gray-400">
                        <Mail className="w-3 h-3" />
                        {comment.email}
                      </span>
                    )}
                    <span className="flex items-center gap-1 text-xs text-gray-400">
                      <Clock className="w-3 h-3" />
                      {formatDate(comment.created_at)}
                    </span>
                    {!comment.is_approved && (
                      <span className="text-xs bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 rounded px-2 py-0.5">
                        در انتظار تایید
                      </span>
                    )}
                    {comment.is_approved && (
                      <span className="text-xs bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded px-2 py-0.5">
                        تایید شده
                      </span>
                    )}
                  </div>

                  {comment.content ? (
                    <p className="text-xs text-gray-400 dark:text-gray-500 mb-1">
                      مقاله:{' '}
                      <a
                        href={`https://ai.ismc.ir/articles/${comment.content.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 hover:underline dark:text-blue-400"
                      >
                        {comment.content.title}
                      </a>
                    </p>
                  ) : (
                    <p className="text-xs text-gray-400 dark:text-gray-500 mb-1">
                      مقاله: مطلب حذف‌شده
                    </p>
                  )}

                  <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                    {comment.body}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!comment.is_approved && (
                    <button
                      onClick={() => handleApprove(comment.id)}
                      className="p-2 rounded-lg text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors"
                      title="تایید"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={() => handleReject(comment.id)}
                    className="p-2 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                    title="حذف"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* صفحه‌بندی */}
      {meta && meta.last_page > 1 && (
        <div className="flex items-center justify-center gap-2">
          {Array.from({ length: meta.last_page }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              onClick={() => setPage(p)}
              className={`w-9 h-9 rounded-lg text-sm transition-colors ${
                p === meta.current_page
                  ? "bg-blue-600 text-white"
                  : "bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
              }`}
            >
              {p.toLocaleString("fa-IR")}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
