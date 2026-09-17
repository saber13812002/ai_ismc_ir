"use client";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import api from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { getErrorMessage } from "@/lib/api-error";
import { showToast } from "@/components/Toast";
import { useDialog } from "@/components/DialogProvider";
import { toJalali } from "@/lib/jalali";
import {
  MonitorSmartphone,
  ShieldCheck,
  ShieldOff,
  Copy,
  Check,
  Smartphone,
  Loader2,
} from "lucide-react";

interface Session {
  id: number;
  name: string;
  created_at: string;
  last_used_at: string | null;
  is_current: boolean;
}

interface TwoFactorSetup {
  secret: string;
  otpUrl: string;
}

/** پنل امنیتی: ورود دومرحله‌ای (Google Authenticator) و مدیریت نشست‌های فعال */
export default function SecuritySettings() {
  const { user, setTwoFactorEnabled } = useAuth();
  const { confirm } = useDialog();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);

  // وضعیت ورود دومرحله‌ای
  const [twoFactorEnabled, setTwoFactorEnabledLocal] = useState<boolean>(
    !!user?.two_factor_enabled
  );
  const [setup, setSetup] = useState<TwoFactorSetup | null>(null);
  const [setupLoading, setSetupLoading] = useState(false);
  const [code, setCode] = useState("");
  const [codeLoading, setCodeLoading] = useState(false);
  const [showDisableInput, setShowDisableInput] = useState(false);
  const [copied, setCopied] = useState(false);

  const fetchSessions = async () => {
    try {
      const res = await api.get("/auth/sessions");
      setSessions(res.data.data);
    } catch (err) {
      showToast("error", getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // وضعیت 2FA: اگر فعال‌سازی ناتمام مانده، QR را دوباره نشان بده
  const fetchTwoFactorStatus = async () => {
    try {
      const res = await api.get("/auth/two-factor/status");
      const data = res.data.data;
      setTwoFactorEnabledLocal(!!data.enabled);
      if (!data.enabled && data.pending_secret) {
        setSetup({ secret: data.pending_secret, otpUrl: data.otp_url });
      }
    } catch {
      // نادیده گرفتن — وضعیت از روی user خوانده می‌شود
    }
  };

  useEffect(() => {
    fetchSessions();
    fetchTwoFactorStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** مرحله ۱: شروع فعال‌سازی — گرفتن سکرت و QR */
  const handleStartSetup = async () => {
    setSetupLoading(true);
    try {
      const res = await api.post("/auth/two-factor/enable");
      setSetup({ secret: res.data.secret, otpUrl: res.data.otp_url });
    } catch (err) {
      showToast("error", getErrorMessage(err));
    } finally {
      setSetupLoading(false);
    }
  };

  /** مرحله ۲: تأیید اولین کد و فعال‌سازی */
  const handleConfirmSetup = async () => {
    if (!/^\d{6}$/.test(code)) {
      showToast("error", "کد تأیید باید ۶ رقم باشد.");
      return;
    }
    setCodeLoading(true);
    try {
      await api.post("/auth/two-factor/confirm", { code });
      setTwoFactorEnabledLocal(true);
      setTwoFactorEnabled(true);
      setSetup(null);
      setCode("");
      showToast("success", "ورود دومرحله‌ای فعال شد.");
    } catch (err) {
      showToast("error", getErrorMessage(err));
    } finally {
      setCodeLoading(false);
    }
  };

  /** غیرفعال‌سازی با تأیید کد فعلی */
  const handleDisable = async () => {
    if (!/^\d{6}$/.test(code)) {
      showToast("error", "کد تأیید باید ۶ رقم باشد.");
      return;
    }
    setCodeLoading(true);
    try {
      await api.post("/auth/two-factor/disable", { code });
      setTwoFactorEnabledLocal(false);
      setTwoFactorEnabled(false);
      setCode("");
      setShowDisableInput(false);
      showToast("success", "ورود دومرحله‌ای غیرفعال شد.");
    } catch (err) {
      showToast("error", getErrorMessage(err));
    } finally {
      setCodeLoading(false);
    }
  };

  const handleCancelSetup = () => {
    setSetup(null);
    setCode("");
  };

  const copySecret = () => {
    if (!setup) return;
    navigator.clipboard?.writeText(setup.secret).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  const handleRevoke = async (sessionId: number) => {
    const ok = await confirm({
      title: "لغو نشست",
      message: "این نشست بسته خواهد شد و کاربر باید دوباره وارد شود.",
      confirmText: "لغو نشست",
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/auth/sessions/${sessionId}`);
      showToast("success", "نشست لغو شد.");
      fetchSessions();
    } catch (err) {
      showToast("error", getErrorMessage(err));
    }
  };

  const handleRevokeOthers = async () => {
    const ok = await confirm({
      title: "خروج از دستگاه‌های دیگر",
      message: "همه نشست‌ها به‌جز نشست فعلی بسته می‌شوند.",
      confirmText: "خروج از بقیه",
      danger: true,
    });
    if (!ok) return;
    try {
      await api.post("/auth/sessions/revoke-others");
      showToast("success", "همه نشست‌های دیگر لغو شدند.");
      fetchSessions();
    } catch (err) {
      showToast("error", getErrorMessage(err));
    }
  };

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-100 dark:border-gray-800">
      <div className="p-5 border-b border-gray-100 dark:border-gray-800">
        <h2 className="font-bold text-gray-800 dark:text-gray-100">امنیت و نشست‌ها</h2>
      </div>

      {/* ── ورود دومرحله‌ای (Google Authenticator) ── */}
      <div className="p-5 border-b border-gray-100 dark:border-gray-800">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <p className="text-sm font-medium text-gray-800 dark:text-gray-100">
              ورود دومرحله‌ای (Google Authenticator)
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              پس از رمز عبور، کد ۶ رقمی چرخان (۶۰ ثانیه‌ای) از برنامه Google Authenticator خواسته می‌شود.
            </p>
          </div>

          {twoFactorEnabled ? (
            <span className="flex items-center gap-1.5 text-xs font-medium text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 rounded-full px-3 py-1.5">
              <ShieldCheck className="w-3.5 h-3.5" /> فعال
            </span>
          ) : (
            <button
              type="button"
              onClick={handleStartSetup}
              disabled={setupLoading}
              className="flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/40 rounded-full px-3 py-1.5 transition-colors disabled:opacity-50"
            >
              {setupLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <ShieldOff className="w-3.5 h-3.5" />
              )}
              فعال‌سازی
            </button>
          )}
        </div>

        {/* ── مرحله فعال‌سازی: QR + سکرت + تأیید کد ── */}
        {!twoFactorEnabled && setup && (
          <div className="mt-5 rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 p-5">
            <p className="text-sm font-medium text-gray-800 dark:text-gray-100 flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-blue-500" />
              ۱) کد QR را با Google Authenticator اسکن کنید
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              برنامه Google Authenticator را نصب کنید، روی + بزنید و «اسکن کد QR» را انتخاب کنید.
            </p>

            <div className="mt-4 flex flex-col items-center">
              <div className="bg-white dark:bg-white p-3 rounded-xl shadow-sm">
                <QRCodeSVG value={setup.otpUrl} size={180} level="M" />
              </div>
              <p className="text-[11px] text-gray-400 mt-2">کد QR هر ۶۰ ثانیه تغییر می‌کند</p>
            </div>

            <p className="text-sm font-medium text-gray-800 dark:text-gray-100 mt-4 flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-blue-500" />
              ۲) یا سکرت را دستی وارد کنید
            </p>
            <div className="mt-2 flex items-center gap-2">
              <code
                dir="ltr"
                className="flex-1 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-xs text-gray-700 dark:text-gray-300 font-mono break-all"
              >
                {setup.secret}
              </code>
              <button
                type="button"
                onClick={copySecret}
                className="p-2 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors shrink-0"
                aria-label="کپی سکرت"
                title="کپی سکرت"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-green-500" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>

            <p className="text-sm font-medium text-gray-800 dark:text-gray-100 mt-4 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-green-500" />
              ۳) کد ۶ رقمی فعلی را وارد کنید
            </p>
            <div className="mt-2 flex items-center gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                placeholder="مثلاً ۱۲۳۴۵۶"
                dir="ltr"
                className="flex-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-center tracking-[0.4em] text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
              <button
                type="button"
                onClick={handleConfirmSetup}
                disabled={codeLoading || code.length !== 6}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors disabled:opacity-50"
              >
                {codeLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "تأیید و فعال‌سازی"}
              </button>
            </div>

            <button
              type="button"
              onClick={handleCancelSetup}
              className="mt-3 text-xs text-gray-500 dark:text-gray-400 hover:underline"
            >
              انصراف
            </button>
          </div>
        )}

        {/* ── غیرفعال‌سازی ── */}
        {twoFactorEnabled && showDisableInput && (
          <div className="mt-4 rounded-xl border border-red-100 dark:border-red-900/30 bg-red-50 dark:bg-red-900/10 p-4">
            <p className="text-xs text-red-700 dark:text-red-400">
              برای غیرفعال‌سازی، کد ۶ رقمی فعلی Google Authenticator را وارد کنید.
            </p>
            <div className="mt-2 flex items-center gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                placeholder="کد ۶ رقمی"
                dir="ltr"
                className="flex-1 rounded-lg border border-red-200 dark:border-red-800 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-center tracking-[0.4em] text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-red-500/40"
              />
              <button
                type="button"
                onClick={handleDisable}
                disabled={codeLoading || code.length !== 6}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-medium transition-colors disabled:opacity-50"
              >
                {codeLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "غیرفعال‌سازی"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowDisableInput(false);
                  setCode("");
                }}
                className="text-xs text-gray-500 dark:text-gray-400 hover:underline"
              >
                انصراف
              </button>
            </div>
          </div>
        )}

        {twoFactorEnabled && !showDisableInput && (
          <button
            type="button"
            onClick={() => setShowDisableInput(true)}
            className="mt-3 text-xs text-red-600 dark:text-red-400 hover:underline"
          >
            غیرفعال‌سازی ورود دومرحله‌ای
          </button>
        )}
      </div>

      {/* ── نشست‌های فعال ── */}
      <div className="p-5">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-medium text-gray-800 dark:text-gray-100">
            نشست‌های فعال ({sessions.length})
          </p>
          {sessions.length > 1 && (
            <button
              type="button"
              onClick={handleRevokeOthers}
              className="text-xs text-red-600 dark:text-red-400 hover:underline"
            >
              خروج از دستگاه‌های دیگر
            </button>
          )}
        </div>

        {loading ? (
          <p className="text-sm text-gray-400 py-4 text-center">در حال بارگذاری...</p>
        ) : sessions.length === 0 ? (
          <p className="text-sm text-gray-400 py-4 text-center">نشستی یافت نشد</p>
        ) : (
          <ul className="divide-y divide-gray-50 dark:divide-gray-800">
            {sessions.map((s) => (
              <li key={s.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <MonitorSmartphone className="w-5 h-5 text-gray-400 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm text-gray-700 dark:text-gray-300 truncate">
                      {s.name}
                      {s.is_current && (
                        <span className="mr-2 text-xs bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded px-1.5 py-0.5">
                          این دستگاه
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      ورود: {toJalali(s.created_at, "datetime")}
                      {s.last_used_at && ` · آخرین فعالیت: ${toJalali(s.last_used_at, "datetime")}`}
                    </p>
                  </div>
                </div>
                {!s.is_current && (
                  <button
                    type="button"
                    onClick={() => handleRevoke(s.id)}
                    className="text-xs text-red-600 dark:text-red-400 hover:underline shrink-0"
                  >
                    لغو
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
