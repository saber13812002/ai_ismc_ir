import Link from "next/link";
import type { PaginationMeta } from "@/lib/api";

export function ArticlePagination({ meta }: { meta?: PaginationMeta }) {
  if (!meta || meta.last_page < 2) return null;
  const pages = Array.from({ length: meta.last_page }, (_, index) => index + 1);

  return (
    <nav className="article-pagination" aria-label="صفحه‌بندی مقالات">
      {meta.current_page > 1 && <Link href={`/articles?page=${meta.current_page - 1}`}>قبلی</Link>}
      {pages.map((page) => <Link aria-current={page === meta.current_page ? "page" : undefined} className={page === meta.current_page ? "is-current" : ""} href={`/articles?page=${page}`} key={page}>{page.toLocaleString("fa-IR")}</Link>)}
      {meta.current_page < meta.last_page && <Link href={`/articles?page=${meta.current_page + 1}`}>بعدی</Link>}
    </nav>
  );
}
