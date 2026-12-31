# 🖥️ راهنمای استقرار روی سرور لینوکسی

## خلاصه (TL;DR)

```bash
# ۱) کد
git clone git@github.com:<owner>/<repo>.git /var/www/shahrbano && cd /var/www/shahrbano

# ۲) همه‌چیز (ساخت .env، تولید APP_KEY/DB_PASSWORD، build، up، seed، مدیر، smoke test)
bash deploy/deploy.sh
```

---

## ساختار سرویس‌ها

| سرویس | پورت (روی سرور) | توضیح |
| :--- | :--- | :--- |
| `cms_mysql` | `127.0.0.1:3306` | فقط داخلی — روی انترفیس عمومی **اکسپوز نمی‌شود** |
| `cms_backend` | (داخلی 9000) | Laravel/PHP-FPM؛ endpoint سلامت‌سنجی `/up` |
| `cms_nginx` | `8000` | سرویس‌دهنده API: `http://host:8000/api/...` |
| `cms_frontend` | `3000` | پنل ادمین |
| `cms_site` | `3001` | سایت عمومی |

Volumeها: `mysql_data` (دیتابیس)، `uploads_data` (تصاویر/پیوست‌ها)، `laravel_logs`.

---

## ۱) آماده‌سازی سرور (فقط یک‌بار)

```bash
# داکر (اگر نیست)
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER     # و سپس logout/login مجدد

# حین راه‌اندازی، RAM و پورت‌ها
free -h                              # پیشنهاد: حداقل 4GB RAM
sudo ufw allow 8000,3000,3001/tcp    # یا در Security Group ابری
```

## ۲) کپی کد و اجرای اسکریپت استقرار

```bash
git clone git@github.com:<owner>/<repo>.git /var/www/shahrbano
cd /var/www/shahrbano
bash deploy/deploy.sh
```

**اسکریپت به‌ترتیب این کارها را انجام می‌دهد:**

1. ساخت `.env` از `.env.example` + تولید خودکار `APP_KEY` و `DB_PASSWORD` قوی + `chmod 600`
2. `docker compose up -d --build` — پنج سرویس؛ entrypoint بک‌اند **خودکار** مایگریشن،
   `permissions:sync` و storage link را اجرا می‌کند
3. انتظار تا `http://127.0.0.1:8000/up` جواب بدهد (حداکثر ۵ دقیقه)
4. **فقط اگر دیتابیس خالی است:** `db:seed` (در صورت `SEED_ON_FIRST_RUN=true`)
   و `admin:create` با `ADMIN_EMAIL`/`ADMIN_PASSWORD` از `.env`
   (اگر خالی بودند، ایمیل `admin@localhost` با رمز تولیدی — در خروجی یک‌بار نمایش داده می‌شود)
5. smoke test هر سه سرویس + نمایش آدرس‌های دسترسی

## ۳) تنظیمات دستی `.env` (پیشنهادی قبل از `deploy.sh`)

```bash
cp .env.example .env && nano .env
```

| متغیر | مثال production |
| :--- | :--- |
| `DB_PASSWORD` | `openssl rand -base64 24` → کپی |
| `APP_KEY` | `php -r 'echo "base64:".base64_encode(random_bytes(32)).PHP_EOL;'` |
| `SITE_URL` | `http://203.0.113.10:3001` یا `https://news.example.com` |
| `ADMIN_URL` | `http://203.0.113.10:3000` یا `https://admin.example.com` |
| `PUBLIC_API_URL` | `http://203.0.113.10:8000/api` یا `https://api.example.com` |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | ایمیل/رمز مدیر (اختیاری؛ تولیدی هم می‌شود) |

> ⚠️ مقادیر `*_URL` باید **دقیقاً** همان آدرسی باشد که کاربر در مرورگر
> تایپ می‌کند (CORS روی این مقادیر استوار است — `backend/config/cors.php`).

## ۴) به‌روزرسانی (بعد از اولین استقرار)

> ⚖️ **قانون دائمی Git/دیپلوی (تصویب ۲۰۲۶-۱۲-۳۱):** قبل از هر کاری بخش [AGENTS.md](../AGENTS.md) را بخوانید. خلاصه:
> ۱) **GitHub فقط از روی سرور** `root@172.30.0.133` push می‌شود (هرگز از ماشین محلی).
> ۲) **GitLab داخلی** (`origin`/`new-origin` = `https://git.ai.ismc.ir/common/website/ai_ismc_ir.git`) مستقیم قابل همگام‌سازی است.
> ۳) **قانون طلایی:** هیچ تغییری فقط روی سرور یا working tree محلی نماند — هر تغییر معتبر همزمان روی هر دو remote push شود، با commit تمیز Conventional Commit و بدون فایل `tmp_*`؛ build/deploy سرور همیشه از همان commit ثبت‌شده.
> ۴) **چرخه:** commit → push هر دو remote → pull هم‌کامیت روی سرور و build/recreate کانتینرهای متأثر → تست سلامت + بررسی لاگ‌های پس از دیپلوی.

```bash
cd /var/www/shahrbano
git pull
bash deploy/deploy.sh        # build فقط imageهای تغییرکرده + up
```
- مایگریشن‌های جدید خودکار اجرا می‌شوند.
- seed/admin **دوباره اجرا نمی‌شوند** (وجود کاربرها تشخیص داده می‌شود).
- دیتابیس و آپلودها در volumeها حفظ می‌مانند.

## ۵) دستورات روزمره

```bash
docker compose ps                 # وضعیت
docker compose logs -f backend    # لاگ زنده
docker compose exec backend php artisan tinker
docker compose exec backend php artisan db:seed --force          # seed دستی
docker compose exec backend php artisan admin:create --email=a@b.c --password=Pass123
docker compose restart frontend site
docker compose down               # خاموش (داده‌ها می‌مانند)
docker compose down -v            # ⚠️ خاموش + پاک‌سازی همه داده‌ها
bash scripts/healthcheck.sh       # چک سلامتِ همه اجزا (docker/neo4j/llm/gradio/دیسک) — خروجی ✅/❌ + خلاصه
```

> برای چک سلامت با مقادیر اختصاصی: `NEO4J_PASSWORD=... LITELLM_URL=http://127.0.0.1:4000 bash scripts/healthcheck.sh`
> (لیست کامل envها در بالای `scripts/healthcheck.sh`)

Backup سریع دیتابیس:
```bash
docker compose exec -T mysql mysqldump -uroot -p"$(grep DB_PASSWORD .env | cut -d= -f2)" cms | gzip > cms-backup-$(date +%F).sql.gz
```

---

## عیب‌یابی

| نشانه | علت/راه‌حل |
| :--- | :--- |
| بک‌اند بالا نمی‌آید و «APP_KEY خالی است» می‌نویسد | `APP_KEY` در `.env` ریشه خالی است؛ تولید کنید و `docker compose up -d` |
| `migrate` خطای اتصال به MySQL | کانتینر mysql هنوز آماده نیست؛ `docker compose logs mysql` — بعد از ~۳۰ ثانیه `docker compose restart backend` |
| پنل ادمین «cannot reach API» | `PUBLIC_API_URL` باید از مرورگر کاربر قابل دسترس باشد + origin دقیقاً در CORS باشد (`FRONTEND_URL`) + فایروال پورت 8000 باز است |
| آپلود تصویر می‌شود ولی نمایش نمی‌دهد | `docker compose exec backend php artisan storage:link` و چک `FILESYSTEM_DISK=public` |
| تغییرات `.env` اعمال نمی‌شود | `docker compose up -d` (بازسازی کانتینر لازم است) — `restart` کافی نیست |
| سایت کند/پاسخ نمی‌دهد | بیلد Next.js ممکن است طول بکشد؛ `docker compose logs site` |
| می‌خواهم پورت‌ها را عوض کنم | `BACKEND_PORT/FRONTEND_PORT/SITE_PORT` در `.env` + باز کردن فایروال + به‌روزرسانی `*_URL`ها |
| CORS error روی دامنه (مثلا `admin.ai.ismc.ir`) | ۱) `FRONTEND_URL` در `.env` باید **دقیقا** برابر origin مرورگر باشد (http/https + domain + port)؛ ۲) بعد از تغییر `.env` حتماً `docker compose up -d backend` (نه restart)؛ ۳) همهٔ زیردامنه‌های `ai.ismc.ir` به‌صورت خودکار whitelist شده‌اند (`backend/config/cors.php`) — اگر بازم خطا بود، origin را در `CORS_EXTRA_ORIGINS` (کاما-جدا) اضافه و `up -d` کنید |
| بعد از حل، دوباره CORS برگشت | معمولاً HTML/JS **کهنهٔ cache** است. از v این نسخه HTML صفحات `Cache-Control: no-cache` دارد؛ اگر بازم تکرار شد: ۱) `curl -I http://admin.../login` → باید `cache-control: no-cache` باشد (اگر `s-maxage=31536000` دیدی یعنی build قدیمی سرو می‌شود → `docker compose build frontend` + `up -d`)؛ ۲) hard refresh مرورگر (Ctrl+Shift+R)؛ ۳) اگر reverse-proxy/CDN جلوی :80 هست، cache آن را flush کنید. CI هم بعد از هر deploy خودکار bundle دامنه را از نظر IP داخلی چک می‌کند (guard) و در صورت آلودگی pipeline می‌افتد |
| هدر امنیتی تکراری (مثلا `X-Frame-Options: DENY, SAMEORIGIN`) | از نسخهٔ جدید فقط middleware لاراول هدرها را ست می‌کند؛ اگر هنوز تکراری دیدی، کانتینر frontend/nginx را `build` مجدد بگیرید |
| سایت عمومی: view/comment/reaction ثبت نمی‌شود (ولی بقیه سالم است) | نسخهٔ قدیمی `NEXT_PUBLIC_SITE_API_URL` (default `localhost:8000`) را در JS مرورگر bake کرده بود؛ با نسخهٔ جدید همه‌جا relative `/api/v1` است — کافیست `site` را `build` مجدد بگیرید و `up -d` |

---

## پیوست: HTTPS با Caddy (اختیاری، خارج از compose)

```bash
sudo apt install caddy        # یا بسته توزیع خودتان
```

`/etc/caddy/Caddyfile`:
```
news.example.com {
    handle /api/* {
        reverse_proxy 127.0.0.1:8000
    }
    reverse_proxy 127.0.0.1:3001
}

admin.example.com {
    reverse_proxy 127.0.0.1:3000
}
```

سپس در `.env`:
```
SITE_URL=https://news.example.com
ADMIN_URL=https://admin.example.com
PUBLIC_API_URL=https://news.example.com/api
```
و `docker compose up -d` (Caddy خودکار گواهی Let's Encrypt می‌گیرد).
پس از آن پورت‌های 8000/3000/3001 در فایروال را ببندید.
