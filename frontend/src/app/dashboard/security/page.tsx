"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import { getErrorMessage } from "@/lib/api-error";
import { showToast } from "@/components/Toast";
import { useDialog } from "@/components/DialogProvider";
import {
  Shield,
  Key,
  Globe,
  Clock,
  Upload,
  Activity,
  Save,
  Loader2,
  Eye,
  EyeOff,
  Info,
  Ban,
} from "lucide-react";

interface SecuritySettings {
  id: number;
  login_rate_limit: number;
  login_rate_decay: number;
  twofa_rate_limit: number;
  upload_rate_limit: number;
  api_rate_limit: number;
  recaptcha_enabled: boolean;
  recaptcha_site_key: string | null;
  recaptcha_secret_key: string | null;
  recaptcha_min_score: number;
  ip_block_max_attempts: number;
  ip_block_duration: number;
  updated_at: string | null;
}

export default function SecuritySettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<SecuritySettings | null>(null);
  const [showSecretKey, setShowSecretKey] = useState(false);
  const { confirm } = useDialog();

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await api.get("/security-settings");
      setSettings(res.data.data);
    } catch (err) {
      showToast("error", getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!settings) return;

    const ok = await confirm({
      title: "ذخیره تنظیمات امنیتی",
      message: "آیا از تغییرات اطمینان دارید؟ تغییرات فوری اعمال می‌شوند.",
      confirmText: "ذخیره",
    });
    if (!ok) return;

    setSaving(true);
    try {
      const payload: Record<string, any> = {
        login_rate_limit: settings.login_rate_limit,
        login_rate_decay: settings.login_rate_decay,
        twofa_rate_limit: settings.twofa_rate_limit,
        upload_rate_limit: settings.upload_rate_limit,
        api_rate_limit: settings.api_rate_limit,
        recaptcha_enabled: settings.recaptcha_enabled,
        recaptcha_min_score: settings.recaptcha_min_score,
        ip_block_max_attempts: settings.ip_block_max_attempts,
        ip_block_duration: settings.ip_block_duration,
      };

      // فقط کلیدهای جدید رو بفرست (نه masked رو)
      if (settings.recaptcha_site_key) {
        payload.recaptcha_site_key = settings.recaptcha_site_key;
      }
      if (settings.recaptcha_secret_key && !settings.recaptcha_secret_key.startsWith("••••")) {
        payload.recaptcha_secret_key = settings.recaptcha_secret_key;
      }

      await api.put("/security-settings", payload);
      showToast("success", "تنظیمات امنیتی با موفقیت ذخیره شد.");
      fetchSettings(); // دریافت مجدد برای mask شدن کلیدها
    } catch (err) {
      showToast("error", getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const updateField = (field: keyof SecuritySettings, value: any) => {
    if (!settings) return;
    setSettings({ ...settings, [field]: value });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
        <span className="mr-2 text-gray-500">در حال بارگذاری...</span>
      </div>
    );
  }

  if (!settings) {
    return (
      <div className="text-center py-20 text-gray-500">
        خطا در دریافت تنظیمات
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* سربرگ */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
            <Shield className="w-6 h-6 text-blue-600" />
            تنظیمات امنیتی
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            مدیریت محدودیت نرخ درخواست و تأیید امنیتی
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 font-medium text-sm"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          ذخیره تغییرات
        </button>
      </div>

      {/* ── محدودیت نرخ درخواست ── */}
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-100 dark:border-gray-800">
        <div className="p-5 border-b border-gray-100 dark:border-gray-800">
          <h2 className="font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
            <Activity className="w-5 h-5 text-orange-500" />
            محدودیت نرخ درخواست (Rate Limiting)
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            جلوگیری از سوءاستفاده و حملات brute force
          </p>
        </div>

        <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* نرخ ورود */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
              <Key className="w-4 h-4 text-blue-500" />
              محدودیت ورود
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={100}
                value={settings.login_rate_limit}
                onChange={(e) =>
                  updateField("login_rate_limit", parseInt(e.target.value) || 5)
                }
                className="w-20 px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 text-center focus:ring-2 focus:ring-blue-500/40 outline-none"
              />
              <span className="text-sm text-gray-500 dark:text-gray-400">
                تلاش در هر
              </span>
              <input
                type="number"
                min={1}
                max={60}
                value={settings.login_rate_decay}
                onChange={(e) =>
                  updateField("login_rate_decay", parseInt(e.target.value) || 1)
                }
                className="w-16 px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 text-center focus:ring-2 focus:ring-blue-500/40 outline-none"
              />
              <span className="text-sm text-gray-500 dark:text-gray-400">
                دقیقه
              </span>
            </div>
            <p className="text-xs text-gray-400 dark:text-gray-500 flex items-center gap-1">
              <Info className="w-3 h-3" />
              هر {settings.login_rate_decay} دقیقه حداکثر {settings.login_rate_limit} تلاش مجاز
            </p>
          </div>

          {/* نرخ 2FA */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
              <Shield className="w-4 h-4 text-green-500" />
              محدودیت تأیید ۲ مرحله‌ای
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={100}
                value={settings.twofa_rate_limit}
                onChange={(e) =>
                  updateField("twofa_rate_limit", parseInt(e.target.value) || 10)
                }
                className="w-20 px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 text-center focus:ring-2 focus:ring-blue-500/40 outline-none"
              />
              <span className="text-sm text-gray-500 dark:text-gray-400">
                کد در دقیقه
              </span>
            </div>
            <p className="text-xs text-gray-400 dark:text-gray-500 flex items-center gap-1">
              <Info className="w-3 h-3" />
              جلوگیری از حدس کد ۶ رقمی
            </p>
          </div>

          {/* نرخ آپلود */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
              <Upload className="w-4 h-4 text-purple-500" />
              محدودیت آپلود
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={200}
                value={settings.upload_rate_limit}
                onChange={(e) =>
                  updateField("upload_rate_limit", parseInt(e.target.value) || 20)
                }
                className="w-20 px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 text-center focus:ring-2 focus:ring-blue-500/40 outline-none"
              />
              <span className="text-sm text-gray-500 dark:text-gray-400">
                فایل در دقیقه
              </span>
            </div>
          </div>

          {/* نرخ API */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
              <Globe className="w-4 h-4 text-indigo-500" />
              محدودیت کلی API
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={1000}
                value={settings.api_rate_limit}
                onChange={(e) =>
                  updateField("api_rate_limit", parseInt(e.target.value) || 120)
                }
                className="w-20 px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 text-center focus:ring-2 focus:ring-blue-500/40 outline-none"
              />
              <span className="text-sm text-gray-500 dark:text-gray-400">
                درخواست در دقیقه
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── مسدودسازی خودکار IP ── */}
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-100 dark:border-gray-800">
        <div className="p-5 border-b border-gray-100 dark:border-gray-800">
          <h2 className="font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
            <Shield className="w-5 h-5 text-red-500" />
            مسدودسازی خودکار IP
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            مسدودیت موقت IP بعد از تعداد مشخصی شکست لاگین
          </p>
        </div>

        <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* حداکثر تلاش ناموفق */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
              <Key className="w-4 h-4 text-red-500" />
              حداکثر تلاش ناموفق
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={2}
                max={50}
                value={settings.ip_block_max_attempts}
                onChange={(e) =>
                  updateField("ip_block_max_attempts", parseInt(e.target.value) || 5)
                }
                className="w-20 px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 text-center focus:ring-2 focus:ring-blue-500/40 outline-none"
              />
              <span className="text-sm text-gray-500 dark:text-gray-400">
                بار تلاش ناموفق
              </span>
            </div>
            <p className="text-xs text-gray-400 dark:text-gray-500 flex items-center gap-1">
              <Info className="w-3 h-3" />
              بعد از {settings.ip_block_max_attempts} بار رمز اشتباه، IP مسدود می‌شود
            </p>
          </div>

          {/* مدت مسدودیت */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
              <Clock className="w-4 h-4 text-orange-500" />
              مدت مسدودیت
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={1440}
                value={settings.ip_block_duration}
                onChange={(e) =>
                  updateField("ip_block_duration", parseInt(e.target.value) || 30)
                }
                className="w-20 px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 text-center focus:ring-2 focus:ring-blue-500/40 outline-none"
              />
              <span className="text-sm text-gray-500 dark:text-gray-400">
                دقیقه
              </span>
            </div>
            <p className="text-xs text-gray-400 dark:text-gray-500 flex items-center gap-1">
              <Info className="w-3 h-3" />
              IP مهاجم به مدت {settings.ip_block_duration} دقیقه مسدود می‌شود
            </p>
          </div>
        </div>
      </div>

      {/* ── Google reCAPTCHA ── */}
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-100 dark:border-gray-800">
        <div className="p-5 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
          <div>
            <h2 className="font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
              <Globe className="w-5 h-5 text-blue-500" />
              Google reCAPTCHA v3
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              محافظت از فرم ورود در برابر ربات‌ها
            </p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={settings.recaptcha_enabled}
              onChange={(e) =>
                updateField("recaptcha_enabled", e.target.checked)
              }
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-gray-200 peer-focus:ring-2 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
          </label>
        </div>

        {settings.recaptcha_enabled && (
          <div className="p-5 space-y-5">
            {/* Site Key */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                کلید سایت (Site Key)
              </label>
              <input
                type="text"
                value={settings.recaptcha_site_key || ""}
                onChange={(e) =>
                  updateField("recaptcha_site_key", e.target.value)
                }
                placeholder="6Lc..."
                dir="ltr"
                className="w-full px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 font-mono text-sm focus:ring-2 focus:ring-blue-500/40 outline-none"
              />
            </div>

            {/* Secret Key */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                کلید مخفی (Secret Key)
              </label>
              <div className="relative">
                <input
                  type={showSecretKey ? "text" : "password"}
                  value={settings.recaptcha_secret_key || ""}
                  onChange={(e) =>
                    updateField("recaptcha_secret_key", e.target.value)
                  }
                  placeholder={settings.recaptcha_secret_key?.startsWith("••••") ? "کلید فعلی حفظ شده — برای تغییر مقدار جدید وارد کنید" : "6Le..."}
                  dir="ltr"
                  className="w-full px-3 py-2 pl-10 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 font-mono text-sm focus:ring-2 focus:ring-blue-500/40 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowSecretKey(!showSecretKey)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  {showSecretKey ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {settings.recaptcha_secret_key?.startsWith("••••") && (
                <p className="text-xs text-gray-400 dark:text-gray-500">
                  کلید مخفی ذخیره شده است. برای تغییر، مقدار جدید را وارد کنید.
                </p>
              )}
            </div>

            {/* Min Score */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                حداقل امتیاز (Min Score)
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.1}
                  value={settings.recaptcha_min_score}
                  onChange={(e) =>
                    updateField("recaptcha_min_score", parseFloat(e.target.value))
                  }
                  className="flex-1 accent-blue-600"
                />
                <span className="w-10 text-center text-sm font-mono text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 rounded px-2 py-1">
                  {settings.recaptcha_min_score}
                </span>
              </div>
              <p className="text-xs text-gray-400 dark:text-gray-500">
                ۰ = همه رد می‌شوند · ۰.۵ = پیشنهادی · ۱ = فقط ربات‌های کاملاً واقعی
              </p>
            </div>

            {/* راهنما */}
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
              <p className="text-xs text-blue-700 dark:text-blue-300 leading-relaxed">
                <strong>راهنما:</strong> برای دریافت کلیدها به{" "}
                <a
                  href="https://www.google.com/recaptcha/admin"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-blue-900 dark:hover:text-blue-100"
                >
                  پنل مدیریت reCAPTCHA گوگل
                </a>{" "}
                مراجعه کنید. نوع <strong>reCAPTCHA v3</strong> و گزینه{" "}
                <strong>Score-based</strong> را انتخاب کنید.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* ── زمان آخرین بروزرسانی ── */}
      {settings.updated_at && (
        <p className="text-xs text-gray-400 dark:text-gray-500 text-center">
          آخرین بروزرسانی:{" "}
          {new Date(settings.updated_at).toLocaleDateString("fa-IR", {
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
      )}
    </div>
  );
}
