"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";

export function NewsletterBox({ siteName }: { siteName?: string }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const name = siteName || "تحریریه";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes("@")) {
      setStatus("error");
      setErrorMessage("لطفاً یک نشانی ایمیل معتبر وارد کنید.");
      return;
    }

    setStatus("loading");
    setErrorMessage("");

    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || "/api";
      const res = await fetch(`${apiBase}/public/newsletter/subscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || "خطایی در عضویت رخ داد.");
      }
      setStatus("success");
      setEmail("");
    } catch (err: unknown) {
      setStatus("error");
      const message = err instanceof Error ? err.message : "خطایی رخ داد. لطفاً دوباره تلاش کنید.";
      setErrorMessage(message);
    }
  };

  return (
    <section className="newsletter-box" aria-label="عضویت در خبرنامه تحریریه">
      <div className="newsletter-box__card bg-girih-subtle">
        <div className="newsletter-box__content">
          <span className="newsletter-box__eyebrow">نشریهٔ هفتگی</span>
          <h3 className="newsletter-box__title">همراهی با {name}</h3>
          <p className="newsletter-box__description">
            گزیده‌ای از روایات عمیق، تحلیل‌های اجتماعی و تأملات فرهنگی را هر هفته مستقیماً در صندوق پیام خود دریافت کنید.
          </p>

          <AnimatePresence mode="wait">
            {status === "success" ? (
              <motion.div
                key="success"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="newsletter-box__success-msg"
              >
                <span className="newsletter-box__success-icon" aria-hidden="true">
                  ✓
                </span>
                <span>پیوستن شما به جمع خوانندگان {name} با موفقیت ثبت شد. سپاس از همراهی شما!</span>
              </motion.div>
            ) : (
              <motion.form
                key="form"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onSubmit={handleSubmit}
                className="newsletter-box__form"
                noValidate
              >
                <div className="newsletter-box__input-wrapper">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="نشانی ایمیل شما (مثلاً user@domain.com)"
                    className={`newsletter-box__input ${status === "error" ? "newsletter-box__input--error" : ""}`}
                    disabled={status === "loading"}
                    aria-label="نشانی ایمیل برای عضویت در خبرنامه"
                    required
                  />
                  <button
                    type="submit"
                    disabled={status === "loading"}
                    className="newsletter-box__submit-btn"
                  >
                    {status === "loading" ? (
                      <span className="newsletter-box__spinner" aria-hidden="true" />
                    ) : (
                      "عضویت در خبرنامه"
                    )}
                  </button>
                </div>
                {status === "error" && errorMessage && (
                  <p className="newsletter-box__error-msg" role="alert">
                    {errorMessage}
                  </p>
                )}
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
