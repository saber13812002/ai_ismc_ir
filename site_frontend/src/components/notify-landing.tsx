"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/components/auth-provider";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "https://ai.ismc.ir";

const faNumber = (value: number | string) =>
  String(value).replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);

/** Normalize an Iranian mobile number to 09XXXXXXXXX. */
function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.startsWith("98") && digits.length >= 12) return "0" + digits.slice(2);
  if (digits.startsWith("989") && digits.length >= 12) return "0" + digits.slice(2);
  if (digits.startsWith("0")) return digits;
  if (digits.length === 10) return digits;
  return value.trim();
}

function faDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const [y, m, d] = iso.slice(0, 10).split("-");
  if (!y || !m || !d) return "";
  return faNumber(Number(y)) + "/" + faNumber(Number(m)) + "/" + faNumber(Number(d));
}

type ServiceInfo = {
  title: string;
  description: string;
  is_published: boolean;
  published_at: string | null;
  access_mode: string | null;
};

function NotifyContent() {
  const searchParams = useSearchParams();
  const serviceSlug = searchParams.get("service") || "";
  const { user, token, getToken } = useAuth();

  const [service, setService] = useState<ServiceInfo | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /* Resolve service title for the heading; also fetch its scheduled date. */
  useEffect(() => {
    if (!serviceSlug) return;
    let cancelled = false;
    fetch(`/api/v1/services/${encodeURIComponent(serviceSlug)}`, {
      headers: { Accept: "application/json" },
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("fetch failed"))))
      .then((payload) => {
        if (cancelled) return;
        const data = payload?.data ?? payload;
        setService({
          title: data?.title || serviceSlug,
          description: data?.description || "",
          is_published: data?.is_published !== false,
          published_at: data?.published_at ?? null,
          access_mode: data?.access_mode ?? null,
        });
      })
      .catch(() => {
        if (!cancelled) {
          setService({
            title: serviceSlug,
            description: "",
            is_published: false,
            published_at: null,
            access_mode: null,
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [serviceSlug]);

  /* Prefill the name field from the logged-in user. */
  useEffect(() => {
    if (user?.name) setName(user.name);
    if (user?.phone) setPhone(user.phone);
  }, [user]);

  const handleGoogleLogin = () => {
    const returnUrl = window.location.href;
    window.location.href = `${BACKEND_URL}/api/auth/google/redirect?returnUrl=${encodeURIComponent(returnUrl)}`;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    const authToken = getToken();
    if (!authToken) {
      setError("ابتدا با حساب گوگل وارد شوید.");
      return;
    }

    const normalized = normalizePhone(phone);
    if (!/^09\d{9}$/.test(normalized)) {
      setError("شماره موبایل معتبر نیست. نمونه: 09123456789");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/v1/auth/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ name: name.trim() || undefined, phone: normalized }),
      });

      if (!res.ok) {
        const payload = await res.json().catch(() => null);
        const message =
          payload?.message ||
          (payload?.errors && Object.values(payload.errors).flat().join(" ")) ||
          "ذخیره‌سازی ناموفق بود. دوباره تلاش کنید.";
        throw new Error(message);
      }

      const payload = await res.json();
      if (payload?.user) {
        localStorage.setItem("auth_user", JSON.stringify(payload.user));
        window.dispatchEvent(new CustomEvent("auth-change", { detail: { user: payload.user, token: authToken } }));
      }
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطای ناشناخته");
    } finally {
      setSaving(false);
    }
  };

  const scheduledDate = service ? faDate(service.published_at) : "";

  return (
    <div className="notify-panel">
      <div className="notify-head">
        <span className="notify-eyebrow">اطلاع‌رسانی انتشار</span>
        <h1>
          {service ? (
            <>
              اطلاع از انتشار <em>{service.title}</em>
            </>
          ) : (
            <>اطلاع‌رسانی انتشار خدمات</>
          )}
        </h1>
        <p>
          {service && !service.is_published && service.access_mode === "private"
            ? "این خدمت/ربات هنوز پابلیک نشده است. اطلاعات خود را ثبت کنید تا پس از انتشار عمومی اطلاع‌رسانی شود."
            : "این خدمت/ربات هنوز منتشر نشده است. در دو گام زیر ثبت‌نام کنید تا بلافاصله پس از انتشار اطلاع‌رسانی شود."}
        </p>
        {scheduledDate && (
          <div className="notify-scheduled">
            تاریخ انتشار پیش‌بینی‌شده: <b>{scheduledDate}</b>
          </div>
        )}
      </div>

      {/* STEP 1 — Google login / signup */}
      {!user ? (
        <section className="notify-step" aria-label="گام ۱: ورود با گوگل">
          <div className="notify-step-num">{faNumber(1)}</div>
          <div className="notify-step-body">
            <h2>ورود / ثبت‌نام با جیمیل</h2>
            <p>با حساب گوگل خود وارد شوید یا ثبت‌نام کنید. (One Tap در بالای صفحه نیز فعال است.)</p>
            <button type="button" className="notify-google" onClick={handleGoogleLogin}>
              <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              ورود / ثبت‌نام با گوگل
            </button>
          </div>
        </section>
      ) : (
        <>
          <section className="notify-step is-done" aria-label="گام ۱: ورود با گوگل">
            <div className="notify-step-num">✓</div>
            <div className="notify-step-body">
              <h2>شما وارد شده‌اید</h2>
              <p>حساب: {user.email || user.name}</p>
            </div>
          </section>

          {/* STEP 2 — profile + mobile number */}
          <section className="notify-step" aria-label="گام ۲: تکمیل پروفایل و شماره موبایل">
            <div className="notify-step-num">{faNumber(2)}</div>
            <div className="notify-step-body">
              <h2>تکمیل پروفایل و ثبت شماره موبایل</h2>
              <p>
                شماره موبایل فقط برای اطلاع‌رسانی انتشار استفاده می‌شود.
                {/* TODO(OTP): در فاز بعدی، تأیید شماره موبایل با کد OTP (پیامک) فعال شود. */}
              </p>

              {saved ? (
                <div className="notify-success" role="status">
                  <h3>ثبت شد ✓</h3>
                  <p>
                    شما در لیست اطلاع‌رسانی
                    {service ? ` «${service.title}»` : ""} قرار گرفتید.
                    {scheduledDate ? ` تاریخ انتشار پیش‌بینی‌شده: ${scheduledDate}.` : ""}
                  </p>
                  <Link href="/services" className="notify-back">بازگشت به فهرست خدمات</Link>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="notify-form" noValidate>
                  <label>
                    نام نمایشی
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="نام شما"
                      maxLength={60}
                    />
                  </label>
                  <label>
                    شماره موبایل
                    <input
                      type="tel"
                      inputMode="numeric"
                      dir="ltr"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="09123456789"
                      maxLength={13}
                      required
                    />
                  </label>
                  {error && <div className="notify-error" role="alert">{error}</div>}
                  <button type="submit" className="notify-submit" disabled={saving}>
                    {saving ? "در حال ذخیره…" : "ذخیره و ثبت در لیست اطلاع‌رسانی"}
                  </button>
                </form>
              )}
            </div>
          </section>
        </>
      )}

      <div className="notify-foot">
        <Link href="/services">← بازگشت به فهرست خدمات</Link>
      </div>
    </div>
  );
}

export function NotifyLanding() {
  return (
    <Suspense
      fallback={
        <div className="notify-panel">
          <p>در حال بارگذاری…</p>
        </div>
      }
    >
      <NotifyContent />
    </Suspense>
  );
}