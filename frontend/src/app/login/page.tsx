"use client";

import { useState, useEffect, useRef } from "react";

// صفحهٔ ورود را هرگز statically cache نکن (HTML با s-maxage یک‌ساله سرو می‌شد؛
// HTML کهنه chunkهای JS قدیمی را reference می‌کند و بعد از deploy، مرورگر
// تا cache خالی شود با build قبلی — و هرچه در آن bake شده — کار می‌کند).
export const dynamic = "force-dynamic";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { useAuth } from "@/lib/auth-context";
import { getErrorMessage, getRetryAfter } from "@/lib/api-error";
import { useTheme } from "@/lib/theme-context";
import { executeRecaptcha, isRecaptchaEnabled } from "@/lib/recaptcha";
import {
  Sun,
  Moon,
  ClipboardList,
  AlertCircle,
  Eye,
  EyeOff,
  ShieldCheck,
} from "lucide-react";
import Spotlight from "@/components/aceternity/Spotlight";

export default function LoginPage() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [retryAfter, setRetryAfter] = useState<number | null>(null);
  const [twoFactorUserId, setTwoFactorUserId] = useState<number | null>(null);
  const { login, verifyTwoFactor } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const retryTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  // شمارش معکوس برای محدودیت نرخ درخواست
  useEffect(() => {
    if (retryAfter === null || retryAfter <= 0) return;

    retryTimer.current = setInterval(() => {
      setRetryAfter((prev) => {
        if (prev === null || prev <= 1) {
          if (retryTimer.current) clearInterval(retryTimer.current);
          return null;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (retryTimer.current) clearInterval(retryTimer.current);
    };
  }, [retryAfter]);

  const handleError = (err: unknown) => {
    setError(getErrorMessage(err));
    setRetryAfter(getRetryAfter(err));
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // گوگل reCAPTCHA v3 (نامرئی) — در صورت پیکربندی
      const captchaToken = isRecaptchaEnabled()
        ? await executeRecaptcha("login")
        : null;

      const result = await login(identifier, password, captchaToken);
      if (result.requiresTwoFactor && result.userId) {
        setTwoFactorUserId(result.userId);
        setLoading(false);
        return;
      }
      router.push("/dashboard");
    } catch (err) {
      handleError(err);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!twoFactorUserId) return;
    setError("");
    setLoading(true);

    try {
      await verifyTwoFactor(twoFactorUserId, code);
      router.push("/dashboard");
    } catch (err) {
      handleError(err);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-950 px-4 overflow-hidden">
      {/* نورپردازی آستریتی‌یوآی */}
      <Spotlight className="-top-40 left-0 md:-top-20 md:left-60" fill="#3b82f6" />

      {/* دکمه حالت شب/روز */}
      <button
        type="button"
        onClick={toggleTheme}
        aria-label="تغییر حالت شب و روز"
        className="absolute top-4 left-4 z-20 w-10 h-10 rounded-xl bg-white/80 dark:bg-gray-800/80 backdrop-blur border border-gray-200 dark:border-gray-700 flex items-center justify-center text-gray-600 dark:text-gray-300 shadow-sm hover:shadow transition-all"
      >
        {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
      </button>

      <div className="w-full max-w-md relative z-10">
        <motion.div
          initial={false}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 120, damping: 18 }}
          className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-800 p-8"
        >
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl mx-auto mb-4 flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
              <ClipboardList className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">
              سامانه مدیریت محتوا
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
              {twoFactorUserId
                ? "کد ۶ رقمی Google Authenticator را وارد کنید"
                : "برای ادامه وارد شوید"}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 p-3.5 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/40 rounded-lg flex items-start gap-2.5"
            >
              <AlertCircle className="w-5 h-5 text-red-500 dark:text-red-400 shrink-0 mt-0.5" />
              <div className="text-sm text-red-700 dark:text-red-400 leading-relaxed">
                {error}
                {retryAfter !== null && retryAfter > 0 && (
                  <div className="mt-1 font-medium text-red-600 dark:text-red-300">
                    تلاش مجدد بعد از {retryAfter} ثانیه دیگر
                  </div>
                )}
              </div>
            </div>
          )}

          {twoFactorUserId ? (
            /* مرحله دوم: کد تأیید */
            <form onSubmit={handleVerify} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  کد تأیید (۶ رقم — از Google Authenticator)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={code}
                  onChange={(e) =>
                    setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  required
                  dir="ltr"
                  autoFocus
                  className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-center text-2xl tracking-[0.5em]"
                />
              </div>

              <button
                type="submit"
                disabled={loading || code.length !== 6 || (retryAfter ?? 0) > 0}
                className="w-full py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 font-medium"
              >
                {loading ? "در حال تأیید..." : "تأیید و ورود"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setTwoFactorUserId(null);
                  setCode("");
                  setError("");
                  setRetryAfter(null);
                }}
                className="w-full py-2 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
              >
                بازگشت به ورود
              </button>
            </form>
          ) : (
            /* مرحله اول: شناسه و رمز عبور */
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="identifier"
                  className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                >
                  ایمیل، نام کاربری یا شماره تلفن
                </label>
                <input
                  id="identifier"
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                  autoComplete="username"
                  dir="ltr"
                  placeholder="admin@cms.local"
                  className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition placeholder:text-gray-400 dark:placeholder:text-gray-500"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                >
                  رمز عبور
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                    dir="ltr"
                    className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition pl-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "پنهان کردن رمز" : "نمایش رمز"}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                  >
                    {showPassword ? (
                      <EyeOff className="w-5 h-5" />
                    ) : (
                      <Eye className="w-5 h-5" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || (retryAfter ?? 0) > 0}
                className="w-full py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 font-medium"
              >
                {loading ? "در حال ورود..." : "ورود"}
              </button>

              {isRecaptchaEnabled() && (
                <p className="flex items-center justify-center gap-1.5 text-xs text-gray-400 dark:text-gray-500">
                  <ShieldCheck className="w-4 h-4" />
                  این فرم توسط Google reCAPTCHA محافظت می‌شود.
                </p>
              )}
            </form>
          )}
        </motion.div>
      </div>
    </div>
  );
}
