# برنامه پیاده‌سازی واکنش‌های تحریریه‌ای (Task 2.2) و باکس خبرنامه (Newsletter Box)

## ۱. پیاده‌سازی سمت بک‌اند (Laravel / NestJS API & Database)

### الف) ساخت Migration و مدل ذخیره‌سازی واکنش‌ها:
- ساخت Table جدید `article_reactions` با فیلدهای:
  - `id`
  - `content_id` (foreign key به `contents`)
  - `type` (یکی از مقادیر: `thoughtful`, `inspiring`, `informative`)
  - `ip_address` (برای جلوگیری از اسپم یا آمارگیری)
  - `created_at` / `updated_at`

### ب) ایجاد Endpoint واکنش در API:
- افزودن مسیر `POST /v1/articles/{slug}/react` در `backend/routes/api.php`.
- افزودن متد `react` در `PublicController.php` که:
  - مقاله را بر اساس `slug` پیدا می‌کند.
  - ورودی `type` را اعتبارسنجی می‌کند.
  - واکنش را در دیتابیس ذخیره و تعداد کل واکنش‌ها به همراه پیام موفقیت‌آمیز را برمی‌گرداند.

---

## ۲. پیاده‌سازی سمت فرانت‌اند (Next.js & React Client Components)

### الف) ساخت کامپوننت `EditorialReactions` (`site_frontend/src/components/editorial-reactions.tsx`):
- بلوک شکیل با حاشیه و فاصله‌گذاری استاندارد تحریریه‌ای.
- سه دکمه Outline ظریف با آیکون‌های متناسب برای:
  1. **تأمل‌برانگیز** (`thoughtful`)
  2. **الهام‌بخش** (`inspiring`)
  3. **آگاهی‌بخش** (`informative`)
- افکت‌های انیمیشن نرم با `motion/react` در هنگام کلیک و hover.
- ذخیره حالت انتخاب در `localStorage` کلاینت برای جلوگیری از دوبار ثبت واکنش توسط یک کاربر.
- ارسال درخواست Client-side با `fetch` به `/api/v1/articles/:slug/react` و به‌روزرسانی شمارنده‌ها.

### ب) ساخت کامپوننت `NewsletterBox` (`site_frontend/src/components/newsletter-box.tsx`):
- باکس متمایز با پس‌زمینه `var(--bg-subtle)` و الگوی ظریف گره شهربانو.
- تیتر فاخر با فونت **Pinar**: «همراهی با تحریریهٔ شهربانو».
- متن دعوت باوقار برای دریافت نشریه هفتگی.
- فیلد ایمیل با فوکوس عقیقی/Terracotta (`var(--color-accent)`).
- مدیریت ارسال کلاینت‌ساید با اعتبارسنجی ایمیل، حالت Loading و بازخورد ارسال موفق.

### ج) جاگذاری در صفحه مقاله (`site_frontend/src/app/articles/[slug]/page.tsx`):
- افزودن `EditorialReactions` و `NewsletterBox` بلافاصله پس از بدنه مقاله و قبل از فوتر.