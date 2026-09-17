"use client";

/**
 * گوگل reCAPTCHA v3 — بارگذاری و اجرای نامرئی.
 * فقط زمانی فعال است که NEXT_PUBLIC_RECAPTCHA_SITE_KEY تنظیم شده باشد.
 */

declare global {
  interface Window {
    grecaptcha?: {
      ready: (cb: () => void) => void;
      execute: (
        siteKey: string,
        options: { action: string }
      ) => Promise<string>;
    };
  }
}

const SCRIPT_URL = "https://www.google.com/recaptcha/api.js";

let loadPromise: Promise<void> | null = null;

export function getRecaptchaSiteKey(): string {
  return process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || "";
}

/** آیا کپچا پیکربندی شده است؟ */
export function isRecaptchaEnabled(): boolean {
  return getRecaptchaSiteKey().length > 0;
}

function loadScript(): Promise<void> {
  if (!loadPromise) {
    loadPromise = new Promise((resolve) => {
      const siteKey = getRecaptchaSiteKey();
      if (!siteKey || typeof window === "undefined") {
        resolve();
        return;
      }

      if (window.grecaptcha) {
        resolve();
        return;
      }

      const existing = document.querySelector(
        `script[src^="${SCRIPT_URL}"]`
      );
      if (existing) {
        // اگر اسکریپت در حال بارگذاری است، منتظر ready می‌مانیم
        const wait = () => {
          if (window.grecaptcha) resolve();
          else setTimeout(wait, 200);
        };
        wait();
        return;
      }

      const script = document.createElement("script");
      script.src = `${SCRIPT_URL}?render=${encodeURIComponent(siteKey)}`;
      script.async = true;
      script.defer = true;
      script.onload = () => {
        window.grecaptcha?.ready(() => resolve());
      };
      script.onerror = () => resolve();
      document.head.appendChild(script);
    });
  }
  return loadPromise;
}

/**
 * دریافت توکن کپچا برای یک action خاص.
 * در صورت غیرفعال بودن یا خطا، null برمی‌گردد.
 */
export async function executeRecaptcha(action: string): Promise<string | null> {
  if (!isRecaptchaEnabled() || typeof window === "undefined") {
    return null;
  }

  try {
    await loadScript();
    const siteKey = getRecaptchaSiteKey();
    if (!window.grecaptcha) return null;
    return await window.grecaptcha.execute(siteKey, { action });
  } catch {
    return null;
  }
}
