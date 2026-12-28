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

