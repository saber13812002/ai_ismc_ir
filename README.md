# 🚀 سامانه جامع مدیریت محتوا و خبری (Shahrbano CMS)

سامانه مدیریت محتوا و رسانه‌ای مدرن و مقیاس‌پذیر با معماری **سه‌لایه‌ای (Decoupled Micro-services Architecture)**. این پروژه شامل بخش بک‌اند **Laravel 12 (PHP 8.4)** به همراه وب‌سرور **Nginx** و دیتابیس **MySQL 8.0**، پنل مدیریت پیشرفته **Next.js 16** و سایت عمومی **Next.js 16 (site_frontend)** می‌باشد.

---

## 📐 معماری و لایه‌های پروژه

```text
Shahrbano /
├── backend/          # Laravel 12 (API Core, Auth, Storage, CMS Logic)
├── frontend/         # Next.js 16 (Admin Control Panel - RTL + Tailwind CSS)
├── site_frontend/    # Next.js 16 (Public Website - News & Articles Frontend)
├── deploy/           # اسکریپت استقرار یک‌کلیک روی سرور
├── scripts/          # اسکریپت نصب GitHub Actions Runner
├── docs/             # راهنمای کامل Deploy و CI/CD
├── .github/workflows # CI (lint+test+build) و Deploy خودکار
├── docker-compose.yml# پیکربندی سرویس‌های داکر
├── Makefile          # دستورات سریع مدیریتی و اجرایی
└── .env              # متغیرهای محیطی ریشه پروژه
```

### 🖥️ سرویس‌ها و پورت‌ها

| نام سرویس | فناوری | پورت اصلی | توضیح |
| :--- | :--- | :--- | :--- |
| **Backend API (via Nginx)** | Laravel 12 + PHP-FPM + Nginx | `8000` | هسته اصلی سیستم، احراز هویت Sanctum، مدیریت REST API |
| **Admin Panel** | Next.js 16 (App Router) | `3000` | پنل مدیریتی ادمین با پشتیبانی کامل RTL و تاریخ شمسی |
| **Public Site** | Next.js 16 (`site_frontend`) | `3001` | سایت عمومی ارائه مقالات، اخبار، سئو، Sitemap، نظرات و واکنش‌ها |
| **Database** | MySQL 8.0 | `3306` | پایگاه داده اصلی ذخیره‌سازی داده‌ها |

---

## ⚡ راهنمای سریع راه‌اندازی با داکر (یک استک Compose)

همه سرویس‌ها (`mysql`, `backend`, `nginx`, `frontend`, `site`) در **یک** فایل `docker-compose.yml` با نام استک `shahrbano` هستند. پنل ادمین داخل همین ریپو است؛ بعد از `git clone` پوشه `frontend/` باید Dockerfile داشته باشد.

### پیش‌نیازها
- **Docker** (نسخه 20.10 به بالا)
- **Docker Compose** (نسخه v2.0 به بالا)
- **Make** (اختیاری جهت اجرای آسان دستورات)

### ۱. کلون و متغیرهای محیطی
```bash
git clone <url-ریپو> Shahrbano
cd Shahrbano
cp .env.example .env
```

`APP_KEY` را روی **host** بگذارید (داخل کانتینر فایل `.env` نسازید و `php artisan key:generate` در Docker نزنید):

```bash
php -r 'echo "APP_KEY=base64:".base64_encode(random_bytes(32)).PHP_EOL;'
```

خروجی را در `.env` ریشه پروژه قرار دهید.

### ۲. ساخت و بالا آوردن کل استک
```bash
make up
# یا:
docker compose up -d --build
```

یک استک، پنج سرویس. پورت‌ها: API `8000`، ادمین `3000`، سایت `3001`، MySQL `3306`.

> **نکته بسیار مهم درباره رفتار داکر:**
> هر بار با بالا آمدن کانتینر بک‌اند (`cms_backend`)، **صرفاً مایگریشن‌ها (`php artisan migrate --force`) به صورت خودکار اجرا می‌شوند.**
> تمام عملیات‌های دیگر مانند **دریافت داده‌های اولیه (Seed)** و **ساخت کاربر ادمین (Admin Creation)** کاملاً **دستی** کنترل می‌شوند تا دیتابیس عملیاتی دستکاری ناخواسته نشود.

---

## 🛠️ دستورات مدیریت دستی (Seed & Admin Creation)

پس از بالا آمدن داکر، جهت راه‌اندازی اولیه داده‌ها یا ساخت کاربر مدیر از دستورات زیر استفاده کنید:

### ۱. ساخت کاربر مدیر (Admin Creation)
برای ایجاد اولین مدیر سیستم با دسترسی کامل:

```bash
make admin-create EMAIL=admin@example.com PASSWORD=your_secure_password
```

یا مستقیماً از طریق Docker CLI:
```bash
docker compose exec backend php artisan admin:create --email="admin@example.com" --password="your_secure_password"
```

### ۲. بارگذاری داده‌های پایه و نمونه (Database Seeding)
در صورت نیاز به ایجاد داده‌های اولیه (دسته، تگ، مقالات نمونه، نظرات، تنظیمات اولیه سایت):

```bash
make db-seed
```

یا از طریق Docker CLI:
```bash
docker compose exec backend php artisan db:seed --force
```

### ۳. همگام‌سازی دسترسی‌ها و نقش‌ها (Permissions Sync)
```bash
make permissions-sync
```

---

## ⚙️ دستورات کاربردی Makefile

| دستور | کاربرد |
| :--- | :--- |
| `make up` | ساخت و اجرای کانتینرها به صورت Background |
| `make down` | خاموش کردن و متوقف‌سازی کانتینرها |
| `make logs` | مشاهده لاگ‌های زنده تمام سرویس‌ها |
| `make admin-create EMAIL=... PASSWORD=...` | ساخت کاربر مدیر جدید یا ارتقای نقش |
| `make db-seed` | اجرای دستی سیدر دیتابیس |
| `make permissions-sync` | همگام‌سازی کاتالوگ نقش‌ها و دسترسی‌های Spatie |
| `make artisan CMD="<command>"` | اجرای دستورات دلخواه Artisan داخل کانتینر بک‌اند |

---

## 🖥️ استقرار روی سرور لینوکسی

تمام جزئیات در [docs/DEPLOY.md](docs/DEPLOY.md) است. خلاصه:

```bash
# ۱) کد را روی سرور کپی کنید
git clone git@github.com:<owner>/<repo>.git /var/www/shahrbano && cd /var/www/shahrbano

# ۲) یک‌کلیک (ساخت .env + تولید APP_KEY/DB_PASSWORD + build + up + seed + مدیر + smoke test)
bash deploy/deploy.sh
```

اسکریپت به‌ترتیب: ساخت `.env` → `docker compose up -d --build` → صبر برای `/up` →
**فقط در اولین اجرا** `db:seed` + `admin:create` → smoke test سه سرویس.
دیتابیس فقط روی `127.0.0.1` اکسپوز می‌شود.

| سرویس | آدرس روی سرور |
| :--- | :--- |
| API | `http://SERVER_IP:8000` |
| پنل ادمین | `http://SERVER_IP:3000` |
| سایت عمومی | `http://SERVER_IP:3001` |

## 🔄 CI/CD (GitHub Actions + Self-Hosted Runner)

کامل در [docs/CICD.md](docs/CICD.md) است. خلاصه:

- **`.github/workflows/ci.yml`** — روی هر PR/push (runnerهای GitHub):
  - backend: `Pint` + `PHPUnit`
  - frontend / site_frontend: `lint` + `tsc --noEmit` + `next build`
- **`.github/workflows/deploy.yml`** — روی هر push به `main` (self-hosted runner روی سرور):
  merge Secrets/Variables با `.env` → `docker compose up -d --build` →
  wait `/up` → first-run init (seed+admin) → smoke test.

**راه‌اندازی Runner (فقط یک‌بار، روی سرور):**

```bash
# Token از: GitHub → Settings → Actions → Runners → New self-hosted runner
bash scripts/setup-runner.sh <RUNNER_TOKEN> <owner>/<repo>
```

بعد از آن، این Secrets/Variables را در GitHub (Settings → Secrets and variables → Actions) تعریف کنید:

| نوع | نام |
| :--- | :--- |
| Secret | `APP_KEY`، `DB_PASSWORD`، `REVALIDATE_SECRET`، `ADMIN_PASSWORD` |
| Variable | `ADMIN_EMAIL`، `SITE_URL`، `ADMIN_URL`، `PUBLIC_API_URL` |

---

## 💻 راه‌اندازی محلی (بدون داکر)

در صورتی که قصد توسعه محلی بدون داکر را دارید:

### ۱. سرویس دیتابیس MySQL
یک دیتابیس با مشخصات زیر بسازید:
- Database: `cms`
- User: `cms_user`
- Password: `secret`

### ۲. راه‌اندازی بک‌اند (Laravel)
```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate
php artisan permissions:sync
php artisan admin:create --email=admin@example.com --password=password123
./serve.sh
```

### ۳. راه‌اندازی پنل ادمین (Next.js)
```bash
cd frontend
npm install
npm run dev
```

### ۴. راه‌اندازی سایت عمومی (Next.js - site_frontend)
```bash
cd site_frontend
npm install
npm run dev
```

---

## ✨ ویژگی‌ها و قابلیت‌های کلیدی

### 🔑 مدیریت دسترسی و امنیت (Auth & Security)
- احراز هویت امن با **Laravel Sanctum**
- سیستم نقش‌ها و دسترسی‌ها با **Spatie Permission** (مدیر، ویراستار، نویسنده)
- احراز هویت دو مرحله‌ای (TOTP / 2FA)
- ثبت لاگ‌های امنیتی، مدیریت IPهای مسدود شده و امنیت درخواست‌ها

### 📝 مدیریت محتوا و رسانه (CMS Core)
- چرخه کامل ایجاد، بررسی، تایید/رد و انتشار اخبار و مقالات
- مدیریت نسخه‌بندی محتوا (Content Versions)
- دسته‌بندی سلسله‌مراتبی (Categories) همراه با تصویر
- برچسب‌گذاری (Tags) و کلیدواژه‌ها
- فایل‌های پیوست و گالری تصاویر
- مدیریت نظرات کاربران (پاسخ‌دهی، تایید/رد)
- مدیریت واکنش‌ها به مقالات (Article Reactions)

### 📊 آمار و تنظیمات (Analytics & Site Settings)
- ماژول اختصاصی ثبت بازدیدها (Page Views) به تفکیک IP و آمار روزانه/ماهانه
- تنظیمات پویا برای لوگو، کاور، رنگ سازمانی، متا تگ‌ها و شبکه‌های اجتماعی
- مدیریت منوهای پویای سایت (هدر، فوتر، منوی اصلی)

### 🌐 سایت عمومی و سئو (Public Frontend & SEO)
- پیاده‌سازی با Next.js 16 (`site_frontend`) و Tailwind CSS
- ساختار کاملاً بهینه‌شده برای موتورهای جستجو (SEO Friendly)
- متاتگ‌های Open Graph و Twitter Cards
- خروجی استاندارد JSON-LD (Schema.org Article)
- تولید نقشه سایت (`sitemap.xml`) و پیکربندی `robots.txt`

---

## 📄 مجوز استفاده (License)

این پروژه تحت مجوز [MIT](LICENSE) منتشر شده است.
