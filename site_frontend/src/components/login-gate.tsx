"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";

interface LoginGateProps {
  children: React.ReactNode;
  articleViewsThreshold?: number;
}

export function LoginGate({ children, articleViewsThreshold = 3 }: LoginGateProps) {
  const [showGate, setShowGate] = useState(false);
  const [viewCount, setViewCount] = useState(0);
  const [showSupportForm, setShowSupportForm] = useState(false);
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    // Don't show gate to authenticated users
    if (user) {
      setShowGate(false);
      return;
    }

    // Get view count from localStorage
    const storedCount = localStorage.getItem("article_view_count");
    const count = storedCount ? parseInt(storedCount, 10) : 0;
    setViewCount(count);

    // Check if we should show the gate
    if (count >= articleViewsThreshold) {
      setShowGate(true);
    }
  }, [user, isLoading, articleViewsThreshold]);

  const incrementViewCount = () => {
    const newCount = viewCount + 1;
    setViewCount(newCount);
    localStorage.setItem("article_view_count", newCount.toString());

    if (newCount >= articleViewsThreshold && !user) {
      setShowGate(true);
    }
  };

  const handleCloseGate = () => {
    setShowGate(false);
    // Reset counter after dismissing
    localStorage.setItem("article_view_count", "0");
  };

  const handleLogin = () => {
    const returnUrl = encodeURIComponent(window.location.href);
    router.push(`/login?returnUrl=${returnUrl}`);
  };

  const handleSupportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const formData = new FormData(form);
    
    // Here you would typically send this to your support API
    console.log("Support form submitted:", {
      name: formData.get("name"),
      mobile: formData.get("mobile"),
    });

    // Show success message
    alert("با تشکر از پیام شما. به زودی با شما تماس خواهیم گرفت.");
    setShowSupportForm(false);
  };

  // Track article views
  useEffect(() => {
    if (!user) {
      incrementViewCount();
    }
  }, [user]);

  return (
    <>
      {children}
      
      {showGate && !user && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-lg shadow-xl max-w-md w-full mx-4 p-6" dir="rtl">
            <div className="text-center mb-6">
              <div className="mx-auto w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center mb-4">
                <span className="text-2xl">🔒</span>
              </div>
              <h2 className="text-xl font-bold text-foreground mb-2">
                برای ادامه مطالعه وارد شوید
              </h2>
              <p className="text-muted text-sm">
                برای دسترسی به تمام امکانات سایت و ادامه مطالعه مقالات، لطفاً وارد حساب کاربری خود شوید یا ثبت‌نام کنید.
              </p>
            </div>

            <div className="space-y-3">
              <button
                onClick={handleLogin}
                className="w-full px-4 py-3 bg-accent text-white font-medium rounded-lg hover:bg-accent/90 transition-colors"
              >
                ورود / ثبت‌نام
              </button>
              
              <button
                onClick={() => setShowSupportForm(true)}
                className="w-full px-4 py-3 text-sm text-accent hover:text-accent/80 transition-colors"
              >
                نیاز به کمک دارید؟
              </button>
              
              <button
                onClick={handleCloseGate}
                className="w-full px-4 py-2 text-sm text-muted hover:text-foreground transition-colors"
              >
                ادامه بدون ورود
              </button>
            </div>

            <div className="mt-4 pt-4 border-t border-border text-center">
              <p className="text-xs text-muted">
                با ورود، شما با{" "}
                <a href="/terms" className="text-accent hover:underline">
                  شرایط استفاده
                </a>{" "}
                و{" "}
                <a href="/privacy" className="text-accent hover:underline">
                  حریم خصوصی
                </a>{" "}
                موافقت می‌کنید.
              </p>
            </div>
          </div>
        </div>
      )}

      {showSupportForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-lg shadow-xl max-w-md w-full mx-4 p-6" dir="rtl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-foreground">فرم پشتیبانی</h3>
              <button
                onClick={() => setShowSupportForm(false)}
                className="text-muted hover:text-foreground transition-colors"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSupportSubmit} className="space-y-4">
              <div>
                <label htmlFor="support-name" className="block text-sm font-medium text-muted mb-2">
                  نام <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="support-name"
                  name="name"
                  required
                  className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/50"
                  placeholder="نام و نام خانوادگی"
                />
              </div>

              <div>
                <label htmlFor="support-mobile" className="block text-sm font-medium text-muted mb-2">
                  موبایل <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  id="support-mobile"
                  name="mobile"
                  required
                  pattern="09[0-9]{9}"
                  className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/50"
                  placeholder="09123456789"
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-accent text-white font-medium rounded-lg hover:bg-accent/90 transition-colors"
                >
                  ارسال
                </button>
                <button
                  type="button"
                  onClick={() => setShowSupportForm(false)}
                  className="flex-1 px-4 py-2 text-muted hover:text-foreground transition-colors"
                >
                  انصراف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}