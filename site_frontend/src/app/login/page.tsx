"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { sendTraceEvent } from "@/lib/trace";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "https://ai.ismc.ir";

function LoginContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [status, setStatus] = useState<string>("");

  useEffect(() => {
    const authCode = searchParams.get("auth_code");
    const returnUrl = searchParams.get("returnUrl");

    if (authCode) {
      setStatus("در حال ورود...");
      
      // Exchange auth code for token
      fetch(`${BACKEND_URL}/api/auth/google/exchange-code?code=${encodeURIComponent(authCode)}`)
        .then((res) => {
          if (!res.ok) {
            throw new Error("Exchange failed");
          }
          return res.json();
        })
        .then((data) => {
          // Store token and user data in localStorage
              localStorage.setItem("token", data.token);
              localStorage.setItem("auth_token", data.token);
              if (data.user) {
                localStorage.setItem("auth_user", JSON.stringify(data.user));
              }
              sendTraceEvent("token_saved_in_storage", { status: "ok" });

          // Dispatch auth-change event so AuthProvider picks up the login
          if (data.user && data.token) {
            window.dispatchEvent(
              new CustomEvent("auth-change", {
                detail: { user: data.user, token: data.token },
              })
            );
          }

          // Redirect to returnUrl (from backend, carried in state) or homepage
          const redirectUrl = data.returnUrl || returnUrl || "/";
          setStatus("با موفقیت وارد شدید. در حال انتقال...");
          
          // Clean the URL
          router.replace("/");
          
          setTimeout(() => {
            window.location.href = redirectUrl;
          }, 1000);
        })
        .catch((error) => {
          console.error("Auth code exchange failed:", error);
          setStatus("خطا در ورود. لطفاً دوباره تلاش کنید.");
        });
    }
  }, [searchParams, router]);

  const handleGoogleLogin = () => {
    const returnUrl = searchParams.get("returnUrl") || window.location.href;
    const googleAuthUrl = `${BACKEND_URL}/api/auth/google/redirect?returnUrl=${encodeURIComponent(returnUrl)}`;
    sendTraceEvent("oauth_redirect_click", { status: "click" });
    window.location.href = googleAuthUrl;
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 px-4">
      <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            ورود به حساب کاربری
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            برای ثبت دیدگاه و تعامل با سایت وارد شوید
          </p>
        </div>

        {status ? (
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-4"></div>
            <p className="text-gray-700 dark:text-gray-300">{status}</p>
          </div>
        ) : (
          <button
            onClick={handleGoogleLogin}
            className="w-full flex items-center justify-center gap-3 px-6 py-3 bg-white border border-gray-300 rounded-lg shadow-sm hover:bg-gray-50 transition-colors text-gray-700 font-medium"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            ورود با گوگل
          </button>
        )}

        <div className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">
          <p>با ورود، شما شرایط استفاده و حریم خصوصی ما را می‌پذیرید.</p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    }>
      <LoginContent />
    </Suspense>
  );
}