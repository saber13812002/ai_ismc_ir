# برنامه پیاده‌سازی سئو (Task 4.1 & Task 4.2)

## ۱. ساخت `app/sitemap.ts` (Sitemap داینامیک):
- ایجاد فایل `site_frontend/src/app/sitemap.ts` بر اساس استاندارد Next.js Metadata Route.
- تعریف `baseUrl` (مثلاً استفاده از `process.env.NEXT_PUBLIC_SITE_URL` با مقدار پیش‌فرض `http://localhost:3000` یا آدرس دکترین دامنه).
- فراخوانی API به مقادیر:
  - `/articles` (لیست مقالات منتشر شده)
  - `/home` (جهت دریافت دسته‌بندی‌ها یا فراخوانی مستقیم API دسته‌بندی‌ها)
- استخراج مسیرهای:
  - صفحه اصلی (`/`)
  - صفحه مقالات (`/articles`)
  - مقالات داینامیک (`/articles/${slug}`) با `lastModified` و `changeFrequency: 'weekly'`
  - دسته‌بندی‌ها (`/categories/${slug}`) با `changeFrequency: 'monthly'`
- بازگرداندن آرایه استاندارد `MetadataRoute.Sitemap`.

## ۲. ساخت `app/robots.ts` (فایل Robots.txt):
- ایجاد فایل `site_frontend/src/app/robots.ts` بر اساس استاندارد Next.js Metadata Route.
- تنظیم قانون `rules`:
  - `userAgent: "*"`
  - `allow: "/"`
  - `disallow: ["/api/"]`
- تنظیم `sitemap: `${baseUrl}/sitemap.xml``.

## ۳. تزریق Schema Markup (JSON-LD) در صفحه مقاله (`site_frontend/src/app/articles/[slug]/page.tsx`):
- ساخت ساختار JSON-LD از نوع `NewsArticle` (یا `BlogPosting`):
  ```json
  {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    "headline": article.title,
    "description": article.excerpt || article.title,
    "image": article.cover_image ? [article.cover_image] : [],
    "datePublished": article.published_at,
    "dateModified": article.updated_at || article.published_at,
    "author": {
      "@type": "Person",
      "name": article.author?.name || "تحریریه شهربانو"
    },
    "publisher": {
      "@type": "Organization",
      "name": "شهربانو",
      "logo": {
        "@type": "ImageObject",
        "url": `${baseUrl}/logo.png`
      }
    },
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": `${baseUrl}/articles/${article.slug}`
    }
  }
  ```
- تزریق مستقیم دیتای ساختاریافته در بخش `<head>` یا انتهای DOM صفحه با استفاده از `<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />`.