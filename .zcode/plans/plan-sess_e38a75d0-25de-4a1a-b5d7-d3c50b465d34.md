# برنامه پیاده‌سازی پرونده‌های موضوعی (Task 4.4: Dossiers)

## ۱. پیاده‌سازی سمت بک‌اند (Laravel API Endpoint):
- **افزودن مسیر API:** افزودن `GET /v1/dossiers/{slug}` در `backend/routes/api.php`.
- **افزودن متد در `PublicController.php`:**
  - متد `dossierBySlug(string $slug)` که بر اساس دسته‌بندی، تگ یا اسلاگ پرونده درخواست‌شده، اطلاعات یک پروندهٔ لوکس شامل `title`, `subtitle`, `description`, `editor_note`, `cover_image` و لیست `contents` مرتبط با آن را خروجی می‌دهد.

## ۲. پیاده‌سازی تایپ‌ها در فرانت‌اند (`site_frontend/src/lib/site-types.ts`):
- تعریف تایپ‌های `Dossier` و `DossierPayload`:
  ```typescript
  export type Dossier = {
    id: number;
    title: string;
    subtitle?: string | null;
    slug: string;
    description?: string | null;
    editor_note?: string | null;
    cover_image?: string | null;
  };

  export type DossierPayload = {
    dossier: Dossier;
    contents: Article[];
  };
  ```

## ۳. ایجاد صفحه پرونده‌های موضوعی (`site_frontend/src/app/dossiers/[slug]/page.tsx`):
- **`generateMetadata`:** دریافت متادیتای پرونده بر اساس slug و افزودن عنوان پرونده، توضیحات و og:image.
- **Header لوکس پرونده:**
  - هدر عریض با تصویر پوشش (Cover Image) و لایه تیره/گرادینت و افکت پسیو لوکس.
  - Eyebrow: «پروندهٔ ویژهٔ تحریریه».
  - تیتر فاخر و بزرگ پرونده با فونت **Pinar**.
  - باکس یادداشت سردبیر (Editor Note) با حاشیه عقیقی و استایل تحریریه‌ای برجسته.
- **لیست مقالات:** رندر مقالات در شبکه‌ای جذاب با کامپوننت `ArticleCard`.

## ۴. ایجاد `site_frontend/src/app/dossiers/[slug]/loading.tsx`:
- کامپوننت Loading با Skeleton برای هدر پرونده و شبکه مقالات جهت تجربه کاربری بسیار نرم.

## ۵. افزودن استایل‌های لوکس در `site_frontend/src/app/globals.css`:
- کلاس‌های `.dossier-hero` ،`.dossier-editor-note` و شبکه مقالات پرونده.