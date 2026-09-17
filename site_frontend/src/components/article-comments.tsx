"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import type { Comment } from "@/lib/site-types";

interface ArticleCommentsProps {
  slug: string;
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

export function ArticleComments({ slug }: ArticleCommentsProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [count, setCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isError, setIsError] = useState<boolean>(false);

  // Form states
  const [name, setName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [body, setBody] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string>("");
  const [showToast, setShowToast] = useState<boolean>(false);

  const fetchComments = useCallback(async () => {
    setIsLoading(true);
    setIsError(false);
    try {
      const apiBase = (process.env.NEXT_PUBLIC_SITE_API_URL || "/api/v1").replace(/\/$/, "");
      const res = await fetch(`${apiBase}/articles/${encodeURIComponent(slug)}/comments`);
      if (res.ok) {
        const json = await res.json();
        // Handle Laravel/NestJS wrapper formats: { data: Comment[], count: number } or { data: { data: Comment[] } } or Comment[]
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
      setIsLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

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
      const apiBase = (process.env.NEXT_PUBLIC_SITE_API_URL || "/api/v1").replace(/\/$/, "");
      const res = await fetch(`${apiBase}/articles/${encodeURIComponent(slug)}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim() || undefined,
          body: body.trim(),
        }),
      });

      if (res.ok || res.status === 201) {
        setName("");
        setEmail("");
        setBody("");
        setShowToast(true);
        setTimeout(() => setShowToast(false), 6000);
      } else {
        const errJson = await res.json().catch(() => null);
        setFormError(
          errJson?.message || "خطایی در ثبت دیدگاه رخ داد. لطفاً دوباره تلاش کنید."
        );
      }
    } catch {
      setFormError("اتصال به سرور برقرار نشد. لطفاً اینترنت خود را بررسی کنید.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="article-comments" aria-label="دیدگاه‌ها و تأملات">
      {/* سربرگ بخش */}
      <div className="article-comments__header">
        <span className="article-comments__eyebrow">گپ‌وگفت و بازتاب آرا</span>
        <h3 className="article-comments__title">
          تأملات شما {count > 0 && `(${new Intl.NumberFormat("fa-IR").format(count)})`}
        </h3>
      </div>

      {/* فرم ارسال دیدگاه */}
      <form onSubmit={handleSubmit} className="article-comments__form" noValidate>
        <div className="article-comments__form-row">
          <div className="article-comments__field">
            <label htmlFor="comment-name" className="article-comments__label">
              نام شما <span className="text-red-500">*</span>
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
            بازتاب و دیدگاه شما <span className="text-red-500">*</span>
          </label>
          <textarea
            id="comment-body"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="دیدگاه، نقد یا تأمل خود درباره این روایت را بنویسید..."
            className="article-comments__textarea"
            disabled={isSubmitting}
            required
          />
        </div>

        <p className="article-comments__disclaimer">
          🔒 دیدگاه شما پس از بررسی توسط تیم تحریریه منتشر خواهد شد. لطفاً رعایت ادب و احترام متقابل را مد نظر داشته باشید.
        </p>

        {formError && (
          <div className="text-xs text-red-600 bg-red-50 dark:bg-red-950/30 p-2.5 rounded-md border border-red-200 dark:border-red-900/40">
            {formError}
          </div>
        )}

        <motion.button
          type="submit"
          disabled={isSubmitting}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.98 }}
          className="article-comments__submit"
        >
          {isSubmitting ? (
            <>
              <span className="newsletter-box__spinner" aria-hidden="true" />
              <span>در حال ارسال...</span>
            </>
          ) : (
            <span>ارسال دیدگاه</span>
          )}
        </motion.button>
      </form>

      {/* Toast پیام موفقیت */}
      <AnimatePresence>
        {showToast && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            className="article-comments__toast mb-6"
            role="status"
          >
            <span className="article-comments__toast-icon" aria-hidden="true">
              ✓
            </span>
            <span>دیدگاه شما با موفقیت ثبت شد و پس از بررسی توسط تحریریه منتشر می‌شود.</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* لیست دیدگاه‌ها */}
      <div className="article-comments__list">
        {isLoading ? (
          <div className="article-comments__skeleton" aria-label="در حال بارگذاری دیدگاه‌ها">
            {[1, 2, 3].map((i) => (
              <div key={i} className="article-comments__skeleton-item">
                <div className="skeleton-line skeleton-line--name" />
                <div className="skeleton-line skeleton-line--text" />
                <div className="skeleton-line skeleton-line--text-short" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <p className="article-comments__empty">
            خطایی در دریافت دیدگاه‌ها رخ داد.
          </p>
        ) : comments.length === 0 ? (
          <div className="article-comments__empty">
            <span className="article-comments__empty-icon" aria-hidden="true">
              💬
            </span>
            <p>اولین نفری باشید که دیدگاه خود را می‌نویسد.</p>
          </div>
        ) : (
          comments.map((comment) => (
            <CommentItem key={comment.id} comment={comment} />
          ))
        )}
      </div>
    </section>
  );
}

function CommentItem({ comment }: { comment: Comment }) {
  return (
    <article
      className={`article-comment ${comment.is_editorial ? "article-comment--reply" : ""}`}
    >
      <header className="article-comment__meta">
        <span className="article-comment__name">{comment.name}</span>
        {comment.is_editorial && (
          <span className="article-comment__badge" title="پاسخ رسمی تحریریه">
            ✦ تحریریه
          </span>
        )}
        <span aria-hidden="true" className="text-muted text-xs">•</span>
        <time dateTime={comment.created_at} className="article-comment__date">
          {formatDate(comment.created_at)}
        </time>
      </header>
      <p className="article-comment__body">{comment.body}</p>

      {/* پاسخ‌های تو‌رفته (nested replies) */}
      {comment.replies && comment.replies.length > 0 && (
        <div className="mt-3 space-y-3">
          {comment.replies.map((reply) => (
            <CommentItem key={reply.id} comment={reply} />
          ))}
        </div>
      )}
    </article>
  );
}
