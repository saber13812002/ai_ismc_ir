"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth-context";
import api from "@/lib/api";
import { getErrorMessage } from "@/lib/api-error";
import { showToast } from "@/components/Toast";
import {
  User,
  Lock,
  Shield,
  Mail,
  Phone,
  Calendar,
  Eye,
  EyeOff,
  Loader2,
  Check,
} from "lucide-react";

export default function ProfilePage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [form, setForm] = useState({
    current_password: "",
    password: "",
    password_confirmation: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!form.current_password) {
      newErrors.current_password = "رمز عبور فعلی الزامی است";
    }

    if (!form.password) {
      newErrors.password = "رمز عبور جدید الزامی است";
    } else if (form.password.length < 8) {
      newErrors.password = "رمز عبور باید حداقل ۸ کاراکتر باشد";
    }

    if (form.password !== form.password_confirmation) {
      newErrors.password_confirmation = "تأیید رمز عبور مطابقت ندارد";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      await api.post("/auth/change-password", {
        current_password: form.current_password,
        password: form.password,
        password_confirmation: form.password_confirmation,
      });

      showToast("success", "رمز عبور با موفقیت تغییر کرد.");
      setForm({ current_password: "", password: "", password_confirmation: "" });
      setErrors({});
    } catch (err) {
      const msg = getErrorMessage(err);
      if (msg.includes(" فعلی ")) {
        setErrors({ current_password: msg });
      } else {
        showToast("error", msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* سربرگ */}
      <div>
        <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
          <User className="w-6 h-6 text-blue-600" />
          پروفایل کاربری
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          اطلاعات حساب کاربری و تغییر رمز عبور
        </p>
      </div>

      {/* اطلاعات کاربر */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-6">
        <h2 className="font-bold text-gray-800 dark:text-gray-100 mb-4 flex items-center gap-2">
          <User className="w-5 h-5 text-gray-400" />
          اطلاعات حساب
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center text-blue-600 dark:text-blue-300 font-medium">
              {user?.name?.charAt(0) || "؟"}
            </div>
            <div>
              <p className="text-sm font-medium text-gray-800 dark:text-gray-100">
                {user?.name}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {user?.roles?.join("، ")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <Mail className="w-5 h-5 text-gray-400" />
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">ایمیل</p>
              <p className="text-sm text-gray-800 dark:text-gray-100" dir="ltr">
                {user?.email || "—"}
              </p>
            </div>
          </div>

          {user?.phone && (
            <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <Phone className="w-5 h-5 text-gray-400" />
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">تلفن</p>
                <p className="text-sm text-gray-800 dark:text-gray-100" dir="ltr">
                  {user.phone}
                </p>
              </div>
            </div>
          )}

          {user?.username && (
            <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <User className="w-5 h-5 text-gray-400" />
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">نام کاربری</p>
                <p className="text-sm text-gray-800 dark:text-gray-100" dir="ltr">
                  {user.username}
                </p>
              </div>
            </div>
          )}

          {user?.last_login_at && (
            <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <Calendar className="w-5 h-5 text-gray-400" />
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">آخرین ورود</p>
                <p className="text-sm text-gray-800 dark:text-gray-100">
                  {new Date(user.last_login_at).toLocaleDateString("fa-IR", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
            </div>
          )}

          <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <Shield className="w-5 h-5 text-gray-400" />
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">احراز هویت دومرحله‌ای</p>
              <p className={`text-sm font-medium ${user?.two_factor_enabled ? "text-green-600 dark:text-green-400" : "text-gray-500 dark:text-gray-400"}`}>
                {user?.two_factor_enabled ? "فعال ✓" : "غیرفعال"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* فرم تغییر رمز عبور */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-6">
        <h2 className="font-bold text-gray-800 dark:text-gray-100 mb-4 flex items-center gap-2">
          <Lock className="w-5 h-5 text-gray-400" />
          تغییر رمز عبور
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* رمز عبور فعلی */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              رمز عبور فعلی *
            </label>
            <div className="relative">
              <input
                type={showCurrentPassword ? "text" : "password"}
                value={form.current_password}
                onChange={(e) => setForm({ ...form, current_password: e.target.value })}
                className={`w-full px-3 py-2 pl-10 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:text-gray-100 ${
                  errors.current_password
                    ? "border-red-300 dark:border-red-600"
                    : "border-gray-300 dark:border-gray-700"
                }`}
                placeholder="رمز عبور فعلی"
              />
              <button
                type="button"
                onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.current_password && (
              <p className="text-xs text-red-500 mt-1">{errors.current_password}</p>
            )}
          </div>

          {/* رمز عبور جدید */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              رمز عبور جدید *
            </label>
            <div className="relative">
              <input
                type={showNewPassword ? "text" : "password"}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className={`w-full px-3 py-2 pl-10 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:text-gray-100 ${
                  errors.password
                    ? "border-red-300 dark:border-red-600"
                    : "border-gray-300 dark:border-gray-700"
                }`}
                placeholder="حداقل ۸ کاراکتر"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="text-xs text-red-500 mt-1">{errors.password}</p>
            )}
            {form.password && form.password.length >= 8 && (
              <p className="text-xs text-green-500 mt-1 flex items-center gap-1">
                <Check className="w-3 h-3" />
                طول رمز عبور مناسب است
              </p>
            )}
          </div>

          {/* تأیید رمز عبور جدید */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              تأیید رمز عبور جدید *
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                value={form.password_confirmation}
                onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })}
                className={`w-full px-3 py-2 pl-10 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:text-gray-100 ${
                  errors.password_confirmation
                    ? "border-red-300 dark:border-red-600"
                    : "border-gray-300 dark:border-gray-700"
                }`}
                placeholder="رمز عبور جدید را دوباره وارد کنید"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password_confirmation && (
              <p className="text-xs text-red-500 mt-1">{errors.password_confirmation}</p>
            )}
            {form.password && form.password_confirmation && form.password === form.password_confirmation && (
              <p className="text-xs text-green-500 mt-1 flex items-center gap-1">
                <Check className="w-3 h-3" />
                رمز عبور مطابقت دارد
              </p>
            )}
          </div>

          {/* دکمه ذخیره */}
          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-1.5 px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium disabled:opacity-50 transition-colors"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
              {loading ? "در حال ذخیره..." : "تغییر رمز عبور"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
