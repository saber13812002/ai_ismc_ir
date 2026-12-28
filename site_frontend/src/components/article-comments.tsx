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

  const { user, isLoading: isAuthLoading, getToken } = useAuth();
  const isAuthenticated = !!user;

  const fetchComments = useCallback(async () => {
    setIsLoadingComments(true);
    setIsError(false);
    try {
      const apiBase = "/api/v1";
      const res = await fetch(`${apiBase}/articles/${encodeURIComponent(slug)}/comments`);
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
  }, [slug]);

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

    if (!name.trim()) {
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
          name: name.trim(),
          email: email.trim() || undefined,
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

  return (
    <section className="article-comments" aria-label="دیدگاه‌ها و تأملات خوانندگان">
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
          <div className="mb-4 flex items-center gap-3 rounded-lg bg-girih-subtle p-3 border border-border/50">
            <div className="w-8 h-8 rounded-full overflow-hidden border border-border flex items-center justify-center bg-muted/20 text-muted flex-shrink-0">
              {user.avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-sm font-bold">{getInitial(user.name)}</span>
              )}
            </div>
            <span className="text-xs text-muted">
              در حال ثبت دیدگاه با نام <strong className="text-foreground">{user.name}</strong>
            </span>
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
}

function CommentCard({ comment, onReply, isReply = false, siteName, slug }: CommentCardProps) {
  const [likes, setLikes] = useState<number>(comment.likes_count ?? 0);
  const [isLiking, setIsLiking] = useState<boolean>(false);

  // Sync with prop changes (e.g., after re-fetch)
  useEffect(() => {
    setLikes(comment.likes_count ?? 0);
  }, [comment.likes_count]);

  const handleLike = async () => {
    if (isLiking) return;
    setIsLiking(true);
    const prevLikes = likes;
    setLikes((prev) => prev + 1);

    try {
      const res = await fetch(`/api/v1/articles/${encodeURIComponent(slug)}/comments/${comment.id}/like`, {
        method: "POST",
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
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={`article-comment-card ${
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
            <div className="flex items-center gap-2">
              <span className="article-comment-card__author">{comment.name}</span>
              {isEditorial && (
                <span className="article-comment-card__editorial-badge">
                  تحریریهٔ {siteName || "مرکز مدیریت"}
                </span>
              )}
            </div>
            <time dateTime={comment.created_at} className="article-comment-card__date">
              {formatDate(comment.created_at)}
            </time>
          </div>
        </div>

        {/* اکشن‌های نظر (لایک و پاسخ) */}
        <div className="flex items-center gap-2">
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
        </div>
      </header>

      {/* متن اصلی دیدگاه */}
      <div className="article-comment-card__body">
        <p>{comment.body}</p>
      </div>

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
            />
          ))}
        </div>
      )}
    </motion.article>
  );
}
