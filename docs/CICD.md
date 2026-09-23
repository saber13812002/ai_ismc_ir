# 🔄 CI/CD — Shahrbano (GitHub Actions + Self-Hosted Runner)

> 💡 اگر رپو در **GitLab** است، از [.gitlab-ci.yml](../.gitlab-ci.yml) استفاده کنید —
> راهنمای کامل: [docs/GITLAB-CI.md](./GITLAB-CI.md)

## معماری

```
GitHub Repo
  │
  ├─ PR / push → ci.yml  (GitHub-hosted runners)
  │     ├─ backend:      Pint + PHPUnit
  │     ├─ frontend:     Lint + tsc + next build
  │     └─ site_frontend: Lint + tsc + next build
  │
  └─ push to main → deploy.yml (Self-hosted Runner روی سرور شما)
        ├─ checkout
        ├─ merge Secrets/Variables → .env (بدون خراب کردن مقادیر موجود)
        ├─ docker compose up -d --build
        ├─ wait /up
        ├─ first-run: seed + admin:create (فقط وقتی users خالی است)
        └─ smoke test: API :8000/up + Admin :3000 + Site :3001
```

## ۱) نصب Self-Hosted Runner روی سرور (فقط یک‌بار)

### پیش‌نیازها
- Docker + Docker Compose v2 نصب است
- کاربر فعلی بدون sudo روی docker کار می‌کند:
  ```bash
  sudo usermod -aG docker $USER
  # logout/login مجدد، سپس:
  docker info
  ```

### مراحل
1. در GitHub: `repo → Settings → Actions → Runners → New self-hosted runner` (OS: **Linux**)
2. دستور مرحله ۲ را کپی کنید — داخل آن یک `Runner Token` (موقت، ~۱۰ دقیقه) وجود دارد.
3. روی سرور (داخل فولدر رپو) اجرا کنید:
   ```bash
   bash scripts/setup-runner.sh <RUNNER_TOKEN> <owner>/<repo>
   # مثال:
   bash scripts/setup-runner.sh "AuC2..." myorg/ai_ismc_ir
   ```
4. اسکریپت یک کاربر `actions-runner` می‌سازد، پکیج runner را نصب می‌کند و
   سرویس systemd `actions-runner` را با برچسب‌های `self-hosted,linux,docker,x64,shahrbano` فعال می‌کند.
5. در GitHub: `Settings → Actions → Runners` — runner باید **Online** باشد.

### مدیریت runner
```bash
sudo systemctl status actions-runner
sudo journalctl -u actions-runner -f
sudo systemctl restart actions-runner
```

## ۲) Secrets و Variables در GitHub (الزامی قبل از اولین deploy)

مسیر: `repo → Settings → Secrets and variables → Actions`

### Secrets (مخفی)

| نام | مقدار | توضیح |
| :--- | :--- | :--- |
| `APP_KEY` | `base64:...` (تولید: `php -r 'echo "base64:".base64_encode(random_bytes(32)).PHP_EOL;'`) | کلید لاراول |
| `DB_PASSWORD` | رمز قوی ۱۶+ کاراکتر | رمز MySQL — **بعد از اولین اجرا تغییر ندهید** |
| `REVALIDATE_SECRET` | یک رشته تصادفی | کلید revalidation لاراول↔سایت |
| `ADMIN_PASSWORD` | رمز قوی مدیر | فقط در اولین اجرا استفاده می‌شود |

### Variables (غیرمخفی)

| نام | مقدار | توضیح |
| :--- | :--- | :--- |
| `ADMIN_EMAIL` | `admin@yourdomain.com` | ایمیل مدیر |
| `SITE_URL` | `https://yourdomain.com` یا `http://<SERVER_IP>` | آدرس سایت عمومی |
| `ADMIN_URL` | `https://admin.yourdomain.com` یا `http://<SERVER_IP>:3000` | آدرس پنل ادمین |
| `PUBLIC_API_URL` | `https://api.yourdomain.com` یا `http://<SERVER_IP>:8000/api` | آدرس API برای مرورگر |

> ⚠️ **قانون طلایی:** `APP_KEY` و `DB_PASSWORD` فقط در **اولین** استقرار مؤثرند.
> Workflow مقادیر موجود در `.env` سرور را فقط زمانی عوض می‌کند که خالی
> یا placeholder (`change_me*`) باشند؛ در وایدها (redeploy) دست نمی‌زند.

## ۳) Branch Protection (پیشنهادی)

`Settings → Branches → Add rule` برای `main`:
- ✅ **Require status checks to pass before merging** → `ci.yml` (سه job)
- ✅ Require branches to be up to date
- با این تنظیم، هیچ کدی بدون پاس شدن Pint/Tests/Buildها روی سرور deploy نمی‌شود.

## ۴) رفتار deploy و Rollback

- هر push به `main` یک deploy به‌صورت **idempotent** است:
  فقط imageهای تغییرکرده build می‌شوند (compose build cache) و `up -d`
  کانتینرهای عوض‌شده را جایگزین می‌کند. دیتابیس (volume `mysql_data`) دست نمی‌خورد.
- **Rollback فوری:**
  ```bash
  cd /var/www/shahrbano   # یا هر پاتی runner clone می‌کند
  git checkout <commit-قبلی>
  docker compose up -d --build
  ```
  اگر schema دیتابیس عوض شده بود، rollback کد ممکن است با schema ناسازگار باشد —
  برای revert‌های سنگین از **backup دیتابیس** استفاده کنید (بندی بعدی).
- **Backup پیشنهادی (crontab روی سرور):**
  ```bash
  0 3 * * * docker compose -f /path/to/repo/docker-compose.yml exec -T mysql \
    mysqldump -uroot -p"$DB_PASSWORD" cms | gzip > /backups/cms-$(date +\%F).sql.gz
  ```

## ۵) Troubleshooting CI/CD

| مشکل | راه‌حل |
| :--- | :--- |
| Runner در GitHub **Offline** است | `sudo journalctl -u actions-runner -n 50`؛ معمولاً داکر بدون sudo فعال نیست |
| `deploy.yml` اجرا نمی‌شود | بررسی Secrets/Variables؛ بررسی label runner (`shahrbano`) |
| deploy fail با log artifact | `Actions → run → Artifacts → deploy-logs-<sha>` را دانلود کنید |
| smoke test سایت Fail شد | بیلد Next.js ممکن است ۱-۲ دقیقه طول بکشد؛ smoke test تا ۲ دقیقه retry می‌کند — اگر باز هم شکست خورد، `docker compose logs site` |
| CORS 403 روی دامنه واقعی | مقادیر `SITE_URL`/`ADMIN_URL`/`PUBLIC_API_URL` دقیقاً باید با Origin مرورگر یکی باشند (http/https + domain + port) |
