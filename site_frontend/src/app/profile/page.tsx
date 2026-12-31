"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface UserProfile {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  avatar: string | null;
  roles: string[];
  created_at: string;
}

interface LikedComment {
  id: number;
  body: string;
  name: string;
  content: {
    id: number;
    title: string;
    slug: string;
  } | null;
  liked_at: string;
}

export default function ProfilePage() {
  const { user, getToken, isLoading: isAuthLoading } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [likedComments, setLikedComments] = useState<LikedComment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [showSuggestionForm, setShowSuggestionForm] = useState(false);
  const [suggestionTitle, setSuggestionTitle] = useState("");
  const [suggestionBody, setSuggestionBody] = useState("");
  const [isSubmittingSuggestion, setIsSubmittingSuggestion] = useState(false);

  useEffect(() => {
    if (!isAuthLoading && !user) {
      router.push("/login?returnUrl=/profile");
      return;
    }

    if (user) {
      fetchProfile();
      fetchLikedComments();
    }
  }, [user, isAuthLoading, router]);

  const fetchProfile = async () => {
    try {
      const token = getToken();
      const res = await fetch("/api/v1/auth/profile", {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (res.ok) {
        const data = await res.json();
        setProfile(data.user);
        setEditName(data.user.name);
        setEditPhone(data.user.phone || "");
      } else {
        setError("خطا در دریافت اطلاعات پروفایل");
      }
    } catch {
      setError("خطا در ارتباط با سرور");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchLikedComments = async () => {
    try {
      const token = getToken();
      const res = await fetch("/api/v1/auth/likes", {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (res.ok) {
        const data = await res.json();
        setLikedComments(data.data || []);
      }
    } catch {
      console.error("Error fetching liked comments");
    }
  };

  const handleSaveProfile = async () => {
    setIsSaving(true);
    try {
      const token = getToken();
      const res = await fetch("/api/v1/auth/profile", {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: editName,
          phone: editPhone || null,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setProfile(data.user);
        setIsEditing(false);
        // Update localStorage
        localStorage.setItem("auth_user", JSON.stringify(data.user));
        window.dispatchEvent(new CustomEvent("auth-change", { detail: { user: data.user } }));
      } else {
        const errorData = await res.json();
        setError(errorData.message || "خطا در بروزرسانی پروفایل");
      }
    } catch {
      setError("خطا در ارتباط با سرور");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmitSuggestion = async () => {
    if (!suggestionTitle.trim() || !suggestionBody.trim()) {
      setError("لطفاً عنوان و متن پیشنهاد را وارد کنید");
      return;
    }

    setIsSubmittingSuggestion(true);
    try {
      const token = getToken();
      const res = await fetch("/api/v1/content-suggestions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: suggestionTitle,
          body: suggestionBody,
          suggested_by: user?.id,
        }),
      });

      if (res.ok) {
        setSuggestionTitle("");
        setSuggestionBody("");
        setShowSuggestionForm(false);
        setError(null);
        alert("پیشنهاد شما با موفقیت ثبت شد");
      } else {
        const errorData = await res.json();
        setError(errorData.message || "خطا در ثبت پیشنهاد");
      }
    } catch {
      setError("خطا در ارتباط با سرور");
    } finally {
      setIsSubmittingSuggestion(false);
    }
  };

  if (isAuthLoading || isLoading) {
    return (
      <div className="min-h-screen bg-background py-12">
        <div className="container mx-auto px-4">
          <div className="text-center">در حال بارگذاری...</div>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background py-12" dir="rtl">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">پروفایل کاربری</h1>
          <p className="text-muted">مدیریت اطلاعات شخصی و پیشنهادهای شما</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/40 rounded-lg text-red-800 dark:text-red-200">
            {error}
          </div>
        )}

        {/* Profile Information */}
        <div className="bg-card border border-border rounded-lg p-6 mb-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-foreground">اطلاعات شخصی</h2>
            {!isEditing ? (
              <button
                onClick={() => setIsEditing(true)}
                className="px-4 py-2 text-sm font-medium text-accent hover:text-accent/80 transition-colors"
              >
                ویرایش
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  onClick={handleSaveProfile}
                  disabled={isSaving}
                  className="px-4 py-2 text-sm font-medium bg-accent text-white rounded-lg hover:bg-accent/90 disabled:opacity-50 transition-colors"
                >
                  {isSaving ? "در حال ذخیره..." : "ذخیره"}
                </button>
                <button
                  onClick={() => {
                    setIsEditing(false);
                    setEditName(profile?.name || "");
                    setEditPhone(profile?.phone || "");
                  }}
                  className="px-4 py-2 text-sm font-medium text-muted hover:text-foreground transition-colors"
                >
                  انصراف
                </button>
              </div>
            )}
          </div>

          <div className="grid gap-4">
            <div>
              <label className="block text-sm font-medium text-muted mb-2">نام</label>
              {isEditing ? (
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/50"
                />
              ) : (
                <p className="text-foreground">{profile?.name}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-muted mb-2">ایمیل</label>
              <p className="text-foreground">{profile?.email}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-muted mb-2">شماره موبایل</label>
              {isEditing ? (
                <input
                  type="tel"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder="09123456789"
                  className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/50"
                />
              ) : (
                <p className="text-foreground">{profile?.phone || "ثبت نشده"}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-muted mb-2">نقش‌ها</label>
              <div className="flex flex-wrap gap-2">
                {profile?.roles?.map((role) => (
                  <span
                    key={role}
                    className="px-3 py-1 text-xs font-medium bg-accent/10 text-accent rounded-full"
                  >
                    {role}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Liked Comments */}
        <div className="bg-card border border-border rounded-lg p-6 mb-6">
          <h2 className="text-xl font-bold text-foreground mb-4">کامنت‌های لایک شده</h2>
          {likedComments.length === 0 ? (
            <p className="text-muted">هنوز کامنتی را لایک نکرده‌اید</p>
          ) : (
            <div className="space-y-4">
              {likedComments.map((comment) => (
                <div
                  key={comment.id}
                  className="p-4 bg-muted/20 rounded-lg border border-border"
                >
                  <p className="text-foreground mb-2">{comment.body}</p>
                  {comment.content && (
                    <Link
                      href={`/articles/${comment.content.slug}`}
                      className="text-sm text-accent hover:underline"
                    >
                      {comment.content.title}
                    </Link>
                  )}
                  <p className="text-xs text-muted mt-2">
                    لایک شده در: {new Date(comment.liked_at).toLocaleDateString("fa-IR")}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Content Suggestion */}
        <div className="bg-card border border-border rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-foreground">پیشنهاد مطلب جدید</h2>
            <button
              onClick={() => setShowSuggestionForm(!showSuggestionForm)}
              className="px-4 py-2 text-sm font-medium bg-accent text-white rounded-lg hover:bg-accent/90 transition-colors"
            >
              {showSuggestionForm ? "بستن فرم" : "پیشنهاد مطلب جدید"}
            </button>
          </div>

          {showSuggestionForm && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-muted mb-2">
                  عنوان مطلب <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={suggestionTitle}
                  onChange={(e) => setSuggestionTitle(e.target.value)}
                  placeholder="عنوان مطلب پیشنهادی"
                  className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/50"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-muted mb-2">
                  توضیحات <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={suggestionBody}
                  onChange={(e) => setSuggestionBody(e.target.value)}
                  placeholder="چرا این مطلب باید پوشش داده شود؟ چه موضوعی را پوشش می‌دهد؟"
                  rows={4}
                  className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/50"
                />
              </div>

              <button
                onClick={handleSubmitSuggestion}
                disabled={isSubmittingSuggestion}
                className="px-6 py-2 font-medium bg-accent text-white rounded-lg hover:bg-accent/90 disabled:opacity-50 transition-colors"
              >
                {isSubmittingSuggestion ? "در حال ثبت..." : "ثبت پیشنهاد"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}