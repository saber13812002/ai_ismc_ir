"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/** تبدیل ارقام انگلیسی به فارسی */
function toPersianDigits(value: number | string): string {
  const digits = "۰۱۲۳۴۵۶۷۸۹";
  return String(value).replace(/\d/g, (d) => digits[Number(d)]);
}

interface SlidingNumberProps {
  value: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}

/**
 * شمارنده کشویی — انیمیت-یوآی (SlidingNumber)
 * هر رقم هنگام تغییر، به‌صورت عمودی اسلاید می‌شود.
 */
export default function SlidingNumber({
  value,
  prefix = "",
  suffix = "",
  className,
}: SlidingNumberProps) {
  const prefersReducedMotion = useReducedMotion();
  const text = toPersianDigits(value);

  return (
    <span dir="ltr" className={cn("inline-flex items-center", className)}>
      {prefix && <span>{prefix}</span>}
      <span className="inline-flex overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}>
          {text.split("").map((char, i) => (
            <motion.span
              key={`${char}-${i}`}
              initial={
                prefersReducedMotion ? false : { y: "100%", opacity: 0 }
              }
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "-100%", opacity: 0 }}
              transition={{
                type: "spring",
                stiffness: 400,
                damping: 30,
                delay: i * 0.02,
              }}
              className="inline-block tabular-nums"
            >
              {char}
            </motion.span>
          ))}
        </AnimatePresence>
      </span>
      {suffix && <span>{suffix}</span>}
    </span>
  );
}
