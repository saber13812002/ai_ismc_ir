"use client";

import { useEffect, useRef } from "react";
import {
  useMotionValue,
  useSpring,
  useTransform,
  motion,
  useReducedMotion,
} from "motion/react";

/** تبدیل ارقام انگلیسی به فارسی */
function toPersianDigits(value: number | string): string {
  const digits = "۰۱۲۳۴۵۶۷۸۹";
  return String(value).replace(/\d/g, (d) => digits[Number(d)]);
}

interface AnimatedNumberProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  className?: string;
}

/**
 * شمارنده متحرک — انیمیت-یوآی (AnimatedNumber)
 * عدد را به‌صورت نرم و با فنر به مقدار هدف انیمیت می‌کند.
 */
export default function AnimatedNumber({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  duration = 1.2,
  className,
}: AnimatedNumberProps) {
  const prefersReducedMotion = useReducedMotion();
  const prevValue = useRef(value);
  const motionValue = useMotionValue(value);
  const spring = useSpring(motionValue, {
    duration,
    bounce: 0,
  });
  const display = useTransform(spring, (v) =>
    toPersianDigits(Number(v).toFixed(decimals))
  );

  useEffect(() => {
    if (prefersReducedMotion) {
      motionValue.set(value);
      return;
    }
    motionValue.set(prevValue.current);
    prevValue.current = value;
    // حرکت به مقدار جدید
    requestAnimationFrame(() => {
      spring.set(value);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <motion.span dir="ltr" className={className}>
      {prefix}
      <motion.span>{display}</motion.span>
      {suffix}
    </motion.span>
  );
}
