"use client";

export default function Error({ reset }: { reset: () => void }) {
  return <main className="empty-page"><p className="eyebrow">خطا</p><h1>دریافت محتوا با مشکل روبه‌رو شد</h1><p>لطفاً چند لحظه دیگر دوباره تلاش کنید.</p><button className="button" onClick={reset} type="button">تلاش دوباره</button></main>;
}
