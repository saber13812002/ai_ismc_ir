import Image from "next/image";
import Link from "next/link";
import type { Category } from "@/lib/site-types";

export function FeaturedCategoryCard({ category, siteName }: { category: Category; siteName?: string }) {
  return (
    <Link className="featured-category-card" href={`/categories/${encodeURIComponent(category.slug)}`}>
      {category.image ? <Image alt="" className="featured-category-card__image" fill sizes="(max-width: 700px) 100vw, 33vw" src={category.image} unoptimized /> : <div className="featured-category-card__fallback" aria-hidden="true" />}
      <span className="featured-category-card__overlay" aria-hidden="true" />
      <span className="featured-category-card__content">
        <span className="chip featured-category-card__eyebrow">موضوع ویژه</span>
        <strong>{category.name}</strong>
        <small>{category.description || `مجموعه‌ای از روایت‌های منتخب ${siteName || "مرکز مدیریت"}`}</small>
      </span>
    </Link>
  );
}
