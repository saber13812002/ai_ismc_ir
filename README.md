# سامانه مدیریت محتوا (CMS)

سیستم مدیریت محتوا سه‌لایه‌ای با **Laravel 12** (backend) و **Next.js 16** (پنل مدیریت) و **NestJS** (سایت عمومی SSR) با پشتیبانی کامل از RTL و تاریخ شمسی.

## معماری پروژه

```
Shahrbano/
├── backend/          # Laravel 12 - API و پنل مدیریت
├── frontend/         # Next.js 16 - پنل ادمین
├── site/             # NestJS - سایت عمومی (SSR + SEO)
├── docker-compose.yml
└── .env              # تنظیمات داکر
```

### سرویس‌ها
| سرویس | پورت | توضیح |
|-------|------|--------|
| Backend API | 8000 | لاراول + MySQL |
| Frontend (پنل) | 3000 | نکست‌جی‌اس |
| Site (عمومی) | 3001 | NestJS + EJS SSR |
| MySQL | 3306 | دیتابیس |

## داکرایزش

```bash
# راه‌اندازی همه سرویس‌ها
docker compose up -d --build

# راه‌اندازی مجدد
docker compose restart

# مشاهده لاگ‌ها
docker compose logs -f

# توقف
docker compose down
```

تنظیمات پورت‌ها و دیتابیس در فایل `.env` ریشه پروژه.

## راه‌اندازی محلی

### ۱. دیتابیس MySQL
```bash
brew install mysql
brew services start mysql
mysql -u root -e "CREATE DATABASE cms; CREATE USER 'cms_user'@'localhost' IDENTIFIED BY 'secret'; GRANT ALL ON cms.* TO 'cms_user'@'localhost';"
```

### ۲. بک‌اند (Laravel)
```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate:fresh --seed
./serve.sh
```

### ۳. پنل مدیریت (Next.js)
```bash
cd frontend
npm install
./serve.sh
```

### ۴. سایت عمومی (NestJS)
```bash
cd site
npm install
npm run start:dev
```

## ویژگی‌ها

### پنل مدیریت
- ✅ مدیریت محتوا با گردشکار رد و ارزیابی
- ✅ مدیریت دسته‌بندی سلسله‌مراتبی
- ✅ مدیریت کلیدواژه‌ها
- ✅ مدیریت کاربران و نقش‌ها (مدیر/ویراستار/نویسنده)
- ✅ مدیریت لوگو و تنظیمات سایت
- ✅ مدیریت منوها (اصلی/فوتر/هدر)
- ✅ ویرایشگر متن غنی RTL
- ✅ آمار بازدید کاربران
- ✅ صفحه‌بندی و فیلتر در همه لیست‌ها
- ✅ تاریخ شمسی
- ✅ تمام صفحات RTL با فونت Vazirmatn

### سایت عمومی
- ✅ فقط محتواهای منتشر شده نمایش داده می‌شوند
- ✅ رندر سمت سرور (SSR) برای SEO
- ✅ Meta tags، Open Graph، Twitter Card
- ✅ JSON-LD Schema برای ربات‌های گوگل
- ✅ sitemap.xml و robots.txt
- ✅ جستجوی محتوا
- ✅ صفحه‌بندی
- ✅ ثبت بازدید هر محتوا
- ✅ آمار بازدید روزانه/هفتگی/ماهانه

### بک‌اند
- ✅ معماری Service/Repository
- ✅ FormRequest‌های کامل با پیغام‌های فارسی
- ✅ API Resource برای تمام خروجی‌ها
- ✅ Exception Handler سفارشی (خطاها مخفی)
- ✅ CORS از env مدیریت می‌شود

## کاربران نمونه

| نقش | ایمیل | رمز عبور |
|------|-------|----------|
| مدیر | admin@cms.local | password |
| ویراستار | editor@cms.local | password |
| نویسنده | author@cms.local | password |

## API Endpoints

### عمومی (بدون احراز هویت)
- `GET /api/public/contents` - محتواهای منتشر شده
- `GET /api/public/contents/{slug}` - نمایش محتوا
- `POST /api/public/contents/{slug}/view` - ثبت بازدید
- `GET /api/public/settings` - تنظیمات سایت
- `GET /api/public/menus` - منوهای سایت

### مدیریت (با احراز هویت)
- `POST /api/auth/login` - ورود
- `GET/POST/PUT/DELETE /api/contents` - مدیریت محتوا
- `GET/POST/PUT/DELETE /api/categories` - مدیریت دسته‌ها
- `GET/POST/PUT/DELETE /api/tags` - مدیریت کلیدواژه‌ها
- `GET/POST/PUT/DELETE /api/users` - مدیریت کاربران
- `GET/PUT /api/settings` - تنظیمات سایت
- `GET/POST/PUT/DELETE /api/menus` - مدیریت منوها
- `GET /api/analytics` - آمار بازدید

### گردشکار محتوا
- `POST /api/contents/{id}/submit` - ارسال برای بررسی
- `POST /api/contents/{id}/publish` - انتشار
- `POST /api/contents/{id}/reject` - رد با دلیل

## SEO
- متا تگ‌ها: title, description, keywords
- Open Graph: og:title, og:description, og:image, og:type
- Twitter Card
- JSON-LD Schema (Article)
- Canonical URL
- sitemap.xml
- robots.txt

## تکنولوژی‌ها
- **بک‌اند**: Laravel 12, Sanctum, Spatie Permission, MySQL 8
- **پنل**: Next.js 16, TypeScript, Tailwind CSS v4, React Quill, jalaali-js
- **سایت**: NestJS 11, EJS, Axios
- **داکر**: Docker Compose, Nginx, PHP-FPM
