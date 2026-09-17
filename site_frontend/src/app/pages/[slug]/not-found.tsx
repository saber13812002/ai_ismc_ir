import Link from "next/link";

export default function StaticPageNotFound() {
  return (
    <main className="empty-page static-page-not-found">
      <p className="eyebrow">راهنمای مسیر</p>
      <h1>این صفحه در دسترس نیست</h1>
      <p>ممکن است نشانی صفحه تغییر کرده باشد یا این محتوا دیگر منتشر نشده باشد.</p>
      <Link className="button" href="/">بازگشت به صفحهٔ اصلی</Link>
    </main>
  );
}
