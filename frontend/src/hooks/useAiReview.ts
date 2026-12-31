import { useState, useEffect } from "react";
import api from "@/lib/api";
import { getErrorMessage } from "@/lib/api-error";

export interface AiReviewResult {
  hints: string[];
  suggested_tags: { name: string }[];
  irrelevant_tags: string[];
  slug_suggestion: string | null;
  excerpt: string;
  table_suggestion: {
    title: string;
    columns: string[];
    rows: string[][];
  } | null;
  newsletter_draft: {
    subject: string;
    body: string;
  } | null;
  cleaned_html: string;
}

export interface AiReviewState {
  available: boolean;
  reason?: string;
  loading: boolean;
  error: string | null;
  result: AiReviewResult | null;
}

export function useAiReview() {
  const [state, setState] = useState<AiReviewState>({
    available: true,
    loading: false,
    error: null,
    result: null,
  });

  // بررسی سلامت سرویس هنگام بارگذاری هوک
  useEffect(() => {
    const checkHealth = async () => {
      try {
        const res = await api.get("/contents/review/status");
        if (!res.data.available) {
          setState((prev) => ({ ...prev, available: false, reason: res.data.reason }));
        }
      } catch (err) {
        // اگر endpoint در دسترس نبود، ممکن است خطای 404 بدهد یا کلا غیرفعال باشد
        // در این حالت دکمه را غیرفعال می‌کنیم
        setState((prev) => ({ ...prev, available: false, reason: "سرویس بررسی هوش مصنوعی در دسترس نیست." }));
      }
    };

    checkHealth();
  }, []);

  const reviewContent = async (payload: {
    title: string;
    body: string;
    excerpt?: string;
    slug?: string;
    status?: string;
    type?: string;
    current_tags?: string[];
  }) => {
    if (!state.available) return;

    setState((prev) => ({ ...prev, loading: true, error: null }));

    try {
      const res = await api.post("/contents/review", payload);
      setState((prev) => ({
        ...prev,
        loading: false,
        result: res.data.data,
      }));
      return res.data.data as AiReviewResult;
    } catch (err) {
      const msg = getErrorMessage(err);
      setState((prev) => ({ ...prev, loading: false, error: msg }));
      throw err;
    }
  };

  const clearResult = () => {
    setState((prev) => ({ ...prev, result: null, error: null }));
  };

  return {
    ...state,
    reviewContent,
    clearResult,
  };
}