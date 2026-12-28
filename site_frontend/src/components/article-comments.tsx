"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import type { Comment } from "@/lib/site-types";
import { sendTraceEvent } from "@/lib/trace";
import { useAuth } from "@/components/auth-provider";

/** Site login URL — users must log in here to comment */
const SITE_LOGIN_URL = "/login";

/** sessionStorage key prefix for pending comment drafts */
const DRAFT_KEY_PREFIX = "pending_comment:";

function saveDraft(slug: string, body: string, parentId: number | null): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(
      `${DRAFT_KEY_PREFIX}${slug}`,
      JSON.stringify({ body, parent_id: parentId, ts: Date.now() })
    );
  } catch { /* quota exceeded — ignore */ }
}

function loadDraft(slug: string): { body: string; parent_id: number | null } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(`${DRAFT_KEY_PREFIX}${slug}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    // Expire after 30 minutes
    if (Date.now() - (parsed.ts || 0) > 30 * 60 * 1000) {
      sessionStorage.removeItem(`${DRAFT_KEY_PREFIX}${slug}`);
      return null;
    }
    return { body: parsed.body || "", parent_id: parsed.parent_id || null };
  } catch {
    return null;
  }
}

function clearDraft(slug: string): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(`${DRAFT_KEY_PREFIX}${slug}`);
  } catch { /* ignore */ }
}

interface ArticleCommentsProps {
  slug: string;
  siteName?: string;
}

function formatDate(value?: string | null): string {
  if (!value) return "به‌تازگی";
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  } catch {
    return "به‌تازگی";
  }
}

/** تولید حرف اول نام برای آواتار متنی */
function getInitial(name: string): string {
  if (!name) return "؟";
  const clean = name.trim().replace(/^آ/, "ا");
  return clean.charAt(0) || "؟";
}

/** تولید رنگ آواتار رندوم اما ثابت بر اساس نام */
const AVATAR_COLORS = [
  "bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200 border-amber-200 dark:border-amber-800/40",
  "bg-rose-100 text-rose-900 dark:bg-rose-950/60 dark:text-rose-200 border-rose-200 dark:border-rose-800/40",
  "bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800/40",
  "bg-sky-100 text-sky-900 dark:bg-sky-950/60 dark:text-sky-200 border-sky-200 dark:border-sky-800/40",
  "bg-purple-100 text-purple-900 dark:bg-purple-950/60 dark:text-purple-200 border-purple-200 dark:border-purple-800/40",
  "bg-stone-100 text-stone-900 dark:bg-stone-800 dark:text-stone-200 border-stone-200 dark:border-stone-700",
];

function getAvatarColorClass(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % AVATAR_COLORS.length;
  return AVATAR_COLORS[index];
}

export function ArticleComments({ slug, siteName }: ArticleCommentsProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [count, setCount] = useState<number>(0);
  const [isLoadingComments, setIsLoadingComments] = useState<boolean>(true);
  const [isError, setIsError] = useState<boolean>(false);
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
  const [editingBody, setEditingBody] = useState<string>("");
  const [isSavingEdit, setIsSavingEdit] = useState<boolean>(false);
  const [editError, setEditError] = useState<string>("");
  const [isDeletingCommentId, setIsDeletingCommentId] = useState<number | null>(null);

  // Form states
  const [name, setName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [body, setBody] = useState<string>("");
  const [replyToId, setReplyToId] = useState<number | null>(null);
  const [replyToName, setReplyToName] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string>("");
  const [showToast, setShowToast] = useState<boolean>(false);
  const draftRestored = useRef(false);

  // Name editing states
  const [isEditingName, setIsEditingName] = useState<boolean>(false);
  const [editingName, setEditingName] = useState<string>("");
  const [isUpdatingName, setIsUpdatingName] = useState<boolean>(false);
  const [nameError, setNameError] = useState<string>("");

  const { user, isLoading: isAuthLoading, getToken } = useAuth();
  const isAuthenticated = !!user;

  const fetchComments = useCallback(async () => {
    setIsLoadingComments(true);
    setIsError(false);
    try {
      const apiBase = "/api/v1";
      const token = getToken();
      const headers: Record<string, string> = {};
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
      const res = await fetch(`${apiBase}/articles/${encodeURIComponent(slug)}/comments`, { headers, cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        const rawList = json.data?.data ?? json.data ?? json;
        const dataList: Comment[] = Array.isArray(rawList) ? rawList : [];
        const rawCount = typeof json.count === "number" ? json.count : json.data?.count;
        setComments(dataList);
        setCount(typeof rawCount === "number" ? rawCount : dataList.length);
      } else {
        setIsError(true);
      }
    } catch {
      setIsError(true);
    } finally {
      setIsLoadingComments(false);
    }
  }, [slug, getToken]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  const handleStartReply = (commentId: number, targetName: string) => {
    setReplyToId(commentId);
    setReplyToName(targetName);
    const formEl = document.getElementById("comment-form-section");
    if (formEl) {
      formEl.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleCancelReply = () => {
    setReplyToId(null);
    setReplyToName("");
  };

  /** Start editing a pending comment */
  const handleStartEdit = (commentId: number, currentBody: string) => {
    setEditingCommentId(commentId);
    setEditingBody(currentBody);
    setEditError("");
  };

  /** Cancel editing a comment */
  const handleCancelEdit = () => {
    setEditingCommentId(null);
    setEditingBody("");
    setEditError("");
  };

  /** Save edited comment */
  const handleSaveEdit = async (commentId: number) => {
    if (!editingBody.trim() || editingBody.trim().length < 2) {
      setEditError("متن دیدگاه باید حداقل ۲ کاراکتر باشد.");
      return;
    }

    setIsSavingEdit(true);
    setEditError("");

    try {
      const apiBase = "/api/v1";
      const token = getToken();

      const res = await fetch(`${apiBase}/articles/${encodeURIComponent(slug)}/comments/${commentId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({ body: editingBody.trim() }),
      });

      if (res.ok) {
        const json = await res.json();
        const updatedComment = json.data;

        // Update comment in the list
        setComments((prev) =>
          prev.map((c) => (c.id === commentId ? { ...c, body: updatedComment.body } : c))
        );

        setEditingCommentId(null);
        setEditingBody("");
        setEditError("");
      } else if (res.status === 403 || res.status === 422) {
        const errJson = await res.json().catch(() => null);
        setEditError(errJson?.message || "خطایی در ویرایش دیدگاه رخ داد.");
      } else {
        setEditError("خطایی در ویرایش دیدگاه رخ داد.");
      }
    } catch {
      setEditError("اتصال به سرور برقرار نشد. لطفاً دوباره تلاش کنید.");
    } finally {
      setIsSavingEdit(false);
    }
  };

  /** Delete a pending comment */
  const handleDeleteComment = async (commentId: number) => {
    if (!confirm("آیا مطمئنید؟")) return;

    setIsDeletingCommentId(commentId);

    try {
      const apiBase = "/api/v1";
      const token = getToken();

      const res = await fetch(`${apiBase}/articles/${encodeURIComponent(slug)}/comments/${commentId}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      });

      if (res.ok) {
        // Remove comment from the list
        setComments((prev) => prev.filter((c) => c.id !== commentId));
        setCount((prev) => Math.max(0, prev - 1));
      } else {
        const errJson = await res.json().catch(() => null);
        alert(errJson?.message || "خطا در حذف دیدگاه");
      }
    } catch {
      alert("اتصال به سرور برقرار نشد. لطفاً دوباره تلاش کنید.");
    } finally {
      setIsDeletingCommentId(null);
    }
  };

  // Restore pending comment draft when user returns from login
  useEffect(() => {
    if (draftRestored.current) return;
    if (!isAuthenticated || isAuthLoading) return;

    const draft = loadDraft(slug);
    if (draft && draft.body) {
      setBody(draft.body);
      if (draft.parent_id) {
        setReplyToId(draft.parent_id);
        setReplyToName("…");
      }
      draftRestored.current = true;
      sendTraceEvent("comment_draft_restored", { slug, status: "ok" });
    }
  }, [slug, isAuthenticated, isAuthLoading]);

  /** Redirect to site login with returnUrl to come back to this page */
  const redirectToLogin = () => {
    if (typeof window === "undefined") return;
    // Save draft before redirecting
    if (body.trim()) {
      saveDraft(slug, body.trim(), replyToId);
      sendTraceEvent("comment_draft_saved", { slug, status: "ok" });
    }
    const returnUrl = encodeURIComponent(window.location.href);
    window.location.href = `${SITE_LOGIN_URL}?returnUrl=${returnUrl}`;
  };

  /** Handle name edit - save new display name */
  const handleUpdateName = async () => {
    if (!user || !editingName.trim()) {
      setNameError("لطفاً نام خود را وارد کنید.");
      return;
    }

    if (editingName.trim().length < 2) {
      setNameError("نام باید حداقل ۲ کاراکتر باشد.");
      return;
    }

    setIsUpdatingName(true);
    setNameError("");

    try {
      const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "";
      const token = getToken();

      const res = await fetch(`${BACKEND_URL}/api/v1/auth/profile`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({ name: editingName.trim() }),
      });

      if (res.ok) {
        const json = await res.json();
        const updatedUser = json.user;

        // Update localStorage
        localStorage.setItem("auth_user", JSON.stringify(updatedUser));

        // Dispatch event so header/footer/mobile update too
        window.dispatchEvent(new CustomEvent("auth-change", { detail: { user: updatedUser } }));

        // Close edit form
        setIsEditingName(false);
        setEditingName("");
        sendTraceEvent("profile_name_updated", { slug, status: "success" });
      } else {
        const errJson = await res.json().catch(() => null);
        setNameError(errJson?.message || "خطایی در بروزرسانی نام رخ داد.");
        sendTraceEvent("profile_name_updated", { slug, status: `error_${res.status}` });
      }
    } catch {
      setNameError("اتصال به سرور برقرار نشد. لطفاً دوباره تلاش کنید.");
      sendTraceEvent("profile_name_updated", { slug, status: "network_error" });
    } finally {
      setIsUpdatingName(false);
    }
  };

  /** Start editing name */
  const handleStartEditName = () => {
    if (!user) return;
    setEditingName(user.name);
    setIsEditingName(true);
    setNameError("");
  };

  /** Cancel name editing */
  const handleCancelEditName = () => {
    setIsEditingName(false);
    setEditingName("");
    setNameError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    // Require login before allowing comment submission
    if (!isAuthenticated) {
      setFormError("برای ثبت دیدگاه باید وارد شوید.");
      // Redirect to login after a short delay so user can read the message
      setTimeout(() => redirectToLogin(), 1500);
      return;
    }

    // For logged-in users, use the name from auth; for non-authenticated users, use the name field
    const commentName = user ? user.name : name.trim();

    if (!commentName) {
      setFormError("لطفاً نام خود را وارد کنید.");
      return;
    }
    if (!body.trim()) {
      setFormError("لطفاً متن دیدگاه را وارد کنید.");
      return;
    }

    setIsSubmitting(true);

    try {
      const apiBase = "/api/v1";
      const token = getToken();

      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const res = await fetch(`${apiBase}/articles/${encodeURIComponent(slug)}/comments`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          name: commentName,
          email: user ? undefined : (email.trim() || undefined),
          body: body.trim(),
          parent_id: replyToId || undefined,
        }),
      });

      if (res.status === 401) {
        setFormError("برای ثبت دیدگاه باید وارد شوید.");
        setTimeout(() => redirectToLogin(), 1500);
        return;
      }

      if (res.ok || res.status === 201) {
        // Clear draft after successful submission
        clearDraft(slug);
        sendTraceEvent("comment_submit_status", { slug, status: "success" });

        // Add the new pending comment to local state immediately
        if (res.status === 201) {
          const json = await res.json().catch(() => null);
          if (json?.data) {
            const newComment: Comment = {
              ...json.data,
              status: 'pending',
              replies: json.data.replies ?? [],
              likes_count: json.data.likes_count ?? 0,
              is_editorial: json.data.is_editorial ?? false,
              user_id: json.data.user_id,
            };
            setComments(prev => [newComment, ...prev]);
            setCount(prev => prev + 1);
          }
        } else {
          // Refetch if no data in response
          fetchComments();
        }

        setName("");
        setEmail("");
        setBody("");
        setReplyToId(null);
        setReplyToName("");
        setShowToast(true);
        setTimeout(() => setShowToast(false), 6500);
      } else {
        sendTraceEvent("comment_submit_status", { slug, status: `error_${res.status}` });
        const errJson = await res.json().catch(() => null);
        setFormError(
          errJson?.message || "خطایی در ثبت دیدگاه رخ داد. لطفاً دوباره تلاش کنید."
        );
      }
    } catch {
      sendTraceEvent("comment_submit_status", { slug, status: "network_error" });
      setFormError("اتصال به سرور برقرار نشد. لطفاً اینترنت خود را بررسی کنید.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Scroll to #comments section on page load for deep linking from admin
  useEffect(() => {
    if (isLoadingComments || typeof window === 'undefined') return;
    if (window.location.hash === '#comments') {
      const el = document.getElementById('comments');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [isLoadingComments]);

  // Refetch comments on auth-change event (e.g., after login)
  useEffect(() => {
    const handleAuthChange = () => {
      fetchComments();
    };
    window.addEventListener('auth-change', handleAuthChange);
    return () => window.removeEventListener('auth-change', handleAuthChange);
  }, [fetchComments]);

  return (
    <section id="comments" className="article-comments scroll-mt-24" aria-label="دیدگاه‌ها و تأملات خوانندگان">
      {/* سربرگ بخش دیدگاه‌ها */}
      <div className="article-comments__header">
        <div className="flex items-center justify-between">
          <div>
            <span className="article-comments__eyebrow">گپ‌وگفت و بازتاب آرا</span>
            <h3 className="article-comments__title">
              تأملات خوانندگان
            </h3>
          </div>
          {count > 0 && (
            <span className="article-comments__count-badge">
              {new Intl.NumberFormat("fa-IR").format(count)} دیدگاه
            </span>
          )}
        </div>
      </div>

      {/* فرم ارسال دیدگاه */}
      <div id="comment-form-section">
        {user ? (
          <div className="mb-4 rounded-lg bg-girih-subtle p-3 border border-border/50">
            {isEditingName ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    placeholder="نام جدید خود را وارد کنید"
                    className="flex-1 px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/50"
                    disabled={isUpdatingName}
                  />
                </div>
                {nameError && (
                  <p className="text-xs text-red-600 bg-red-50 dark:bg-red-950/40 p-2 rounded border border-red-200 dark:border-red-900/50">
                    {nameError}
                  </p>
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleUpdateName}
                    disabled={isUpdatingName}
                    className="px-3 py-1.5 text-xs font-bold bg-accent text-white rounded-lg hover:bg-accent/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {isUpdatingName ? "در حال ذخیره..." : "ذخیره"}
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelEditName}
                    disabled={isUpdatingName}
                    className="px-3 py-1.5 text-xs font-medium text-muted hover:text-foreground transition-colors disabled:opacity-50"
                  >
                    انصراف
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 flex-1">
                  <div className="w-8 h-8 rounded-full overflow-hidden border border-border flex items-center justify-center bg-muted/20 text-muted flex-shrink-0">
                    {user.avatar ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-sm font-bold">{getInitial(user.name)}</span>
                    )}
                  </div>
                  <div className="flex-1">
                    <span className="text-xs text-muted">در حال ثبت دیدگاه با نام</span>
                    <p className="text-sm font-bold text-foreground">{user.name}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleStartEditName}
                  className="text-xs font-medium text-accent hover:text-accent/80 transition-colors"
                >
                  ویرایش نام
                </button>
              </div>
            )}
          </div>
        ) : !isAuthLoading ? (
          <div className="mb-4 flex items-center justify-between rounded-lg bg-amber-50 dark:bg-amber-950/20 p-3 border border-amber-200 dark:border-amber-900/40">
            <span className="text-xs text-amber-800 dark:text-amber-200">
              برای ثبت دیدگاه، لطفاً وارد حساب کاربری خود شوید.
            </span>
            <button
              type="button"
              onClick={redirectToLogin}
              className="text-xs font-bold text-amber-900 dark:text-amber-100 hover:underline"
            >
              ورود / ثبت‌نام
            </button>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="article-comments__form bg-girih-subtle" noValidate>
          <div className="article-comments__form-header">
            <h4 className="article-comments__form-title">
              {replyToName ? (
                <span className="flex items-center gap-2">
                  <span>پاسخ به دیدگاه</span>
                  <span className="font-bold text-accent">«{replyToName}»</span>
                </span>
              ) : (
                "روایت یا دیدگاه خود را بنویسید"
              )}
            </h4>
            {replyToName && (
              <button
                type="button"
                onClick={handleCancelReply}
                className="text-xs text-muted hover:text-red-500 transition-colors"
              >
                ✕ انصراف از پاسخ
              </button>
            )}
          </div>

          {!user && (
            <div className="article-comments__form-row">
              <div className="article-comments__field">
                <label htmlFor="comment-name" className="article-comments__label">
                  نام و نام خانوادگی <span className="text-red-500">*</span>
                </label>
                <input
                  id="comment-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="مثلاً مریم احمدی"
                  className="article-comments__input"
                  disabled={isSubmitting}
                  required
                />
              </div>

              <div className="article-comments__field">
                <label htmlFor="comment-email" className="article-comments__label">
                  نشانی ایمیل <span className="text-xs text-muted font-normal">(اختیاری — منتشر نمی‌شود)</span>
                </label>
                <input
                  id="comment-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@domain.com"
                  className="article-comments__input"
                  disabled={isSubmitting}
                />
              </div>
            </div>
          )}

          <div className="article-comments__field">
            <label htmlFor="comment-body" className="article-comments__label">
              دیدگاه و اندیشه شما <span className="text-red-500">*</span>
            </label>
            <textarea
              id="comment-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="دیدگاه، نقد یا تأمل خود را درباره این روایت بنویسید..."
              className="article-comments__textarea"
              disabled={isSubmitting}
              required
            />
          </div>

          <div className="article-comments__form-footer">
            <p className="article-comments__disclaimer">
              🔒 دیدگاه شما پس از بررسی توسط سردبیری منتشر خواهد شد.
            </p>

            <motion.button
              type="submit"
              disabled={isSubmitting || !isAuthenticated}
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.97 }}
              className="article-comments__submit"
            >
              {isSubmitting ? (
                <>
                  <span className="newsletter-box__spinner" aria-hidden="true" />
                  <span>در حال ثبت...</span>
                </>
              ) : !isAuthenticated ? (
                <span>برای ثبت دیدگاه وارد شوید</span>
              ) : (
                <span>ارسال دیدگاه</span>
              )}
            </motion.button>
          </div>

          {formError && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-xs text-red-600 bg-red-50 dark:bg-red-950/40 p-3 rounded-lg border border-red-200 dark:border-red-900/50"
            >
              {formError}
            </motion.div>
          )}
        </form>
      </div>

      {/* Toast پیام موفقیت */}
      <AnimatePresence>
        {showToast && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            className="article-comments__toast"
            role="status"
          >
            <span className="article-comments__toast-icon" aria-hidden="true">
              ✨
            </span>
            <div>
              <strong className="block font-bold text-sm">سپاس از همراهی شما!</strong>
              <span className="text-xs opacity-90">دیدگاه شما با موفقیت ثبت شد و پس از بررسی توسط هیئت تحریریه منتشر می‌شود.</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* لیست دیدگاه‌ها */}
      <div className="article-comments__list">
        {isLoadingComments ? (
          <div className="article-comments__skeleton" aria-label="در حال بارگذاری دیدگاه‌ها">
            {[1, 2, 3].map((i) => (
              <div key={i} className="article-comments__skeleton-card">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full skeleton-line" />
                  <div className="space-y-1.5 flex-1">
                    <div className="skeleton-line skeleton-line--name" />
                    <div className="skeleton-line w-24 h-3" />
                  </div>
                </div>
                <div className="space-y-2 mt-3">
                  <div className="skeleton-line skeleton-line--text" />
                  <div className="skeleton-line skeleton-line--text-short" />
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="article-comments__error-box">
            <p>خطایی در بارگذاری دیدگاه‌ها رخ داد. لطفاً صفحه را تازه‌سازی کنید.</p>
          </div>
        ) : comments.length === 0 ? (
          <div className="article-comments__empty bg-girih-subtle">
            <div className="article-comments__empty-icon" aria-hidden="true">
              ✍️
            </div>
            <h4 className="font-bold text-base text-primary mb-1">هنوز دیدگاهی ثبت نشده است</h4>
            <p className="text-sm text-muted">اولین نفری باشید که بازتاب و اندیشه خود را درباره این روایت ثبت می‌کند.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {comments.map((comment) => (
              <CommentCard
                key={comment.id}
                comment={comment}
                onReply={handleStartReply}
                siteName={siteName}
                slug={slug}
                currentUser={user}
                editingCommentId={editingCommentId}
                editingBody={editingBody}
                isSavingEdit={isSavingEdit}
                editError={editError}
                isDeletingCommentId={isDeletingCommentId}
                onStartEdit={handleStartEdit}
                onCancelEdit={handleCancelEdit}
                onSaveEdit={handleSaveEdit}
                onDeleteComment={handleDeleteComment}
                onEditingBodyChange={setEditingBody}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

interface CommentCardProps {
  comment: Comment;
  onReply: (id: number, name: string) => void;
  isReply?: boolean;
  siteName?: string;
  slug: string;
  currentUser?: { id: number; name: string } | null;
  editingCommentId?: number | null;
  editingBody?: string;
  isSavingEdit?: boolean;
  editError?: string;
  isDeletingCommentId?: number | null;
  onStartEdit?: (id: number, body: string) => void;
  onCancelEdit?: () => void;
  onSaveEdit?: (id: number) => void;
  onDeleteComment?: (id: number) => void;
  onEditingBodyChange?: (body: string) => void;
}

function CommentCard({
  comment,
  onReply,
  isReply = false,
  siteName,
  slug,
  currentUser,
  editingCommentId,
  editingBody,
  isSavingEdit,
  editError,
  isDeletingCommentId,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onDeleteComment,
  onEditingBodyChange,
}: CommentCardProps) {
  const [likes, setLikes] = useState<number>(comment.likes_count ?? 0);
  const [isLiking, setIsLiking] = useState<boolean>(false);
  const { user, getToken } = useAuth();
  
  const isOwnPendingComment = comment.status === 'pending' && comment.user_id === currentUser?.id;
  const isEditingThisComment = editingCommentId === comment.id;
  const isDeletingThisComment = isDeletingCommentId === comment.id;

  // Sync with prop changes (e.g., after re-fetch)
  useEffect(() => {
    setLikes(comment.likes_count ?? 0);
  }, [comment.likes_count]);

  const handleLike = async () => {
    if (isLiking) return;

    // Redirect to login if not authenticated
    if (!user) {
      const returnUrl = encodeURIComponent(window.location.href);
      window.location.href = `${SITE_LOGIN_URL}?returnUrl=${returnUrl}`;
      return;
    }

    setIsLiking(true);
    const prevLikes = likes;
    setLikes((prev) => prev + 1);

    try {
      const token = getToken();
      const headers: Record<string, string> = {};
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const res = await fetch(`/api/v1/articles/${encodeURIComponent(slug)}/comments/${comment.id}/like`, {
        method: "POST",
        headers,
      });

      if (!res.ok) {
        // Revert on error
        setLikes(prevLikes);
      }
    } catch {
      // Revert on network error
      setLikes(prevLikes);
    } finally {
      setIsLiking(false);
    }
  };

  const isEditorial = Boolean(comment.is_editorial);
  const avatarBg = isEditorial
    ? "bg-accent text-white border-accent shadow-sm"
    : getAvatarColorClass(comment.name);

  return (
    <motion.article
      id={`comment-${comment.id}`}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={`article-comment-card scroll-mt-24 ${
        isEditorial ? "article-comment-card--editorial" : ""
      } ${isReply ? "article-comment-card--reply" : ""}`}
    >
      <header className="article-comment-card__header">
        <div className="flex items-center gap-3">
          {/* آواتار کاربر یا لوگوی تحریریه */}
          <div
            className={`article-comment-card__avatar border ${avatarBg}`}
            aria-hidden="true"
          >
            {isEditorial ? "✦" : getInitial(comment.name)}
          </div>

          <div className="flex flex-col">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="article-comment-card__author">{comment.name}</span>
              {isEditorial && (
                <span className="article-comment-card__editorial-badge">
                  تحریریهٔ {siteName || "مرکز مدیریت"}
                </span>
              )}
              {isOwnPendingComment && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200 border border-amber-200 dark:border-amber-900/50">
                  در انتظار تأیید
                </span>
              )}
            </div>
            <time dateTime={comment.created_at} className="article-comment-card__date">
              {formatDate(comment.created_at)}
            </time>
          </div>
        </div>

        {/* اکشن‌های نظر (لایک، پاسخ، ویرایش و حذف برای نظرات در انتظار تأیید) */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleLike}
            disabled={isLiking}
            className="article-comment-card__action-btn"
            title="میزان بازتاب این دیدگاه"
          >
            <span aria-hidden="true">🤍</span>
            {likes > 0 && <span>{new Intl.NumberFormat("fa-IR").format(likes)}</span>}
          </button>

          <button
            type="button"
            onClick={() => onReply(comment.id, comment.name)}
            className="article-comment-card__action-btn"
            title="پاسخ به این دیدگاه"
          >
            <span aria-hidden="true">↩</span>
            <span className="hidden sm:inline">پاسخ</span>
          </button>

          {isOwnPendingComment && !isEditingThisComment && (
            <>
              <button
                type="button"
                onClick={() => onStartEdit?.(comment.id, comment.body)}
                className="article-comment-card__action-btn text-amber-600 hover:text-amber-700 dark:text-amber-400 dark:hover:text-amber-300"
                title="ویرایش دیدگاه"
              >
                <span aria-hidden="true">✏️</span>
                <span className="hidden sm:inline">ویرایش</span>
              </button>

              <button
                type="button"
                onClick={() => onDeleteComment?.(comment.id)}
                disabled={isDeletingThisComment}
                className="article-comment-card__action-btn text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 disabled:opacity-50 disabled:cursor-not-allowed"
                title="حذف دیدگاه"
              >
                <span aria-hidden="true">🗑️</span>
                <span className="hidden sm:inline">حذف</span>
              </button>
            </>
          )}
        </div>
      </header>

      {/* متن اصلی دیدگاه یا فرم ویرایش */}
      {isEditingThisComment ? (
        <div className="article-comment-card__body space-y-3">
          <textarea
            value={editingBody}
            onChange={(e) => onEditingBodyChange?.(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/50 resize-y min-h-[100px]"
            placeholder="متن جدید دیدگاه را وارد کنید..."
            disabled={isSavingEdit}
          />
          {editError && (
            <p className="text-xs text-red-600 bg-red-50 dark:bg-red-950/40 p-2 rounded border border-red-200 dark:border-red-900/50">
              {editError}
            </p>
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSaveEdit?.(comment.id)}
              disabled={isSavingEdit}
              className="px-3 py-1.5 text-xs font-bold bg-accent text-white rounded-lg hover:bg-accent/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isSavingEdit ? "در حال ذخیره..." : "ذخیره"}
            </button>
            <button
              type="button"
              onClick={onCancelEdit}
              disabled={isSavingEdit}
              className="px-3 py-1.5 text-xs font-medium text-muted hover:text-foreground transition-colors disabled:opacity-50"
            >
              لغو
            </button>
          </div>
        </div>
      ) : (
        <div className="article-comment-card__body">
          <p>{comment.body}</p>
        </div>
      )}

      {/* لیست پاسخ‌های تو‌رفته (nested replies) */}
      {comment.replies && comment.replies.length > 0 && (
        <div className="article-comment-card__replies">
          {comment.replies.map((reply) => (
            <CommentCard
              key={reply.id}
              comment={reply}
              onReply={onReply}
              isReply={true}
              slug={slug}
              currentUser={currentUser}
              editingCommentId={editingCommentId}
              editingBody={editingBody}
              isSavingEdit={isSavingEdit}
              editError={editError}
              isDeletingCommentId={isDeletingCommentId}
              onStartEdit={onStartEdit}
              onCancelEdit={onCancelEdit}
              onSaveEdit={onSaveEdit}
              onDeleteComment={onDeleteComment}
              onEditingBodyChange={onEditingBodyChange}
            />
          ))}
        </div>
      )}
    </motion.article>
  );
}
