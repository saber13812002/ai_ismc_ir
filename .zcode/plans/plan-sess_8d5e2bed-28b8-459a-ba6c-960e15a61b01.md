## پلن پیاده‌سازی Epic 5 — بخش دیدگاه‌ها (ArticleComments)

### بررسی وضعیت فعلی
- ✅ بک‌اند Laravel: دو endpoint کامل وجود دارد (`GET` و `POST` روی `/api/public/contents/{slug}/comments`)
- ❌ NestJS (لایه میانی): هیچ route پروکسی برای comments ندارد
- ❌ site_frontend: هیچ کامپوننت، type، یا CSS برای comments ندارد
- ❌ صفحه مقاله (`articles/[slug]/page.tsx`): کامپوننت comments ادغام نشده

---

### فایل‌هایی که تغییر می‌کنند

#### 1. `site/src/services/api.service.ts`
اضافه کردن دو متد:
```typescript
async getComments(slug: string): Promise<any>
  → GET {baseUrl}/public/contents/{slug}/comments

async postComment(slug: string, body: { name: string; email?: string; body: string }): Promise<any>
  → POST {baseUrl}/public/contents/{slug}/comments
```

#### 2. `site/src/controllers/site.controller.ts`
اضافه کردن دو route جدید قبل از `@All('*')` fallback:
```typescript
@Get('articles/:slug/comments')
async getComments(@Param('slug') slug: string)

@Post('articles/:slug/comments')  
async postComment(@Param('slug') slug: string, @Body() body: {...})
```

#### 3. `site_frontend/src/lib/site-types.ts`
اضافه کردن type جدید:
```typescript
export type Comment = {
  id: number;
  name: string;
  email?: string | null;
  body: string;
  is_approved: boolean;
  created_at: string;
  // برای پاسخ‌های تحریریه:
  replies?: Comment[];
  is_editorial?: boolean;
}
```

#### 4. `site_frontend/src/components/article-comments.tsx` (فایل جدید)
کامپوننت `'use client'` کامل شامل:
- **فرم ارسال**: فیلد نام (اجباری)، ایمیل (اختیاری)، textarea متن (اجباری)  
  - border-bottom با `--border-subtle` در حالت معمول → `--color-accent` در فوکوس  
  - دکمه submit با animation motion و state loading  
  - پس از submit: toast موفقیت درون کامپوننت ("دیدگاه شما ثبت شد و پس از بررسی منتشر می‌شود")
- **لیست نظرات**: فچ با `useEffect` از `NEXT_PUBLIC_SITE_API_URL/articles/:slug/comments`  
  - هر نظر: نام، تاریخ شمسی (`fa-IR` با `Intl.DateTimeFormat`)، متن  
  - اگر `is_editorial: true` → بج «تحریریه» با `--color-accent`  
  - replies با indent (کلاس `article-comment--reply`) و خط عمودی سمت راست  
  - skeleton loading (3 خط خاکستری) در حال بارگذاری  
  - empty state: «اولین نفری باشید که دیدگاه خود را می‌نویسد»
- پس از ارسال موفق: لیست را refresh می‌کند

#### 5. `site_frontend/src/app/globals.css`
اضافه کردن CSS classes برای comments (هماهنگ با سبک editorial-reactions):
```css
.article-comments { ... }
.article-comments__header { ... }
.article-comments__form { ... }
.article-comments__input { ... }
.article-comments__textarea { ... }
.article-comments__submit { ... }
.article-comments__list { ... }
.article-comment { ... }
.article-comment--reply { border-right: 2px solid var(--color-accent); ... }
.article-comment__meta { ... }
.article-comment__badge { ... }   /* بج «تحریریه» */
.article-comment__body { ... }
.article-comments__empty { ... }
.article-comments__skeleton { ... }
.article-comments__toast { ... }
```

#### 6. `site_frontend/src/app/articles/[slug]/page.tsx`
اضافه کردن import و استفاده از `ArticleComments` بعد از `NewsletterBox`:
```tsx
import { ArticleComments } from "@/components/article-comments";
// ...
<NewsletterBox />
<ArticleComments slug={article.slug} />  // ← اضافه می‌شود
<QuoteShareTooltip />
```

---

### جزئیات طراحی UI
- **رنگ‌ها**: از CSS variables موجود (`--bg-subtle`, `--border-subtle`, `--color-accent`, `--text-muted`, `--text-primary`)
- **تایپوگرافی**: `font-pinar` برای عنوان بخش، `font-iran-yekan` برای بقیه
- **انیمیشن**: `motion` از `motion/react` (در پروژه موجود است)
- **فوکوس input**: `transition: border-color 0.2s` با `--color-accent`
- **Disclaimer**: متن کوچک زیر فرم با `--text-muted`

---

### ترتیب پیاده‌سازی
1. `api.service.ts` (بک‌اند NestJS)
2. `site.controller.ts` (route‌های NestJS)
3. `site-types.ts` (Type جدید)
4. `globals.css` (CSS classes)
5. `article-comments.tsx` (کامپوننت اصلی)
6. `articles/[slug]/page.tsx` (ادغام در صفحه)