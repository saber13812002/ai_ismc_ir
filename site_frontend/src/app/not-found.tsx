import Link from "next/link";

export default function NotFound() {
  return <main className="empty-page"><p className="eyebrow">۴۰۴</p><h1>این صفحه پیدا نشد</h1><p>ممکن است آدرس تغییر کرده باشد یا صفحه دیگر در دسترس نباشد.</p><Link className="button" href="/">بازگشت به خانه</Link></main>;
}
