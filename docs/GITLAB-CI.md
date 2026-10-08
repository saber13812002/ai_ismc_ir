# 🏗️ GitLab CI/CD — Shahrbano (Self-Hosted Runner)

> نسخهٔ GitLab برای CI/CD (معادل `docs/CICD.md` که مربوط به GitHub Actions است).
> Pipeline فایل: [`.gitlab-ci.yml`](../.gitlab-ci.yml) — روی هر push به شاخهٔ پیش‌فرض (default branch) اجرا می‌شود.

## معماری

```
GitLab Repo
  │
  └─ push to default branch (یا Run دستی) → .gitlab-ci.yml (Runner خودسرور)
        ├─ sync کد به دایرکتوری استقراری دائمی ($DEPLOY_DIR) با محافظت از .env
        ├─ مهاجرت .env از استک در حال اجرا (فقط اگر .env نباشد)
        ├─ merge Variables → .env (بدون خراب کردن مقادیر موجود)
        ├─ docker compose up -d --build
        ├─ wait /up (health)
        ├─ first-run: seed + admin:create (فقط وقتی users خالی است)
        └─ smoke test: API :8000/up + Admin :3000 + Site (پورت SITE_PORT در .env، روی server52 = 3002)
```

Job روی **runner خودشده‌ی خود سرور** اجرا می‌شود (executor: `shell`)،
بنابراین مستقیم `docker compose` را روی همان سرور می‌زند — دقیقا‌ً مثل `deploy/deploy.sh`.

> deploy خارج از build-dir موقتِ runner انجام می‌شود: job کد را به دایرکتوری دائمی
> استک روی سرور (`DEPLOY_DIR` در `.gitlab-ci.yml`، روی server52 =
> `/home/saber/saberprojects/ai_ismc_ir`) sync می‌کند و از همان‌جا `compose up`
> می‌زند (عین روال دستی `deploy/deploy.sh`). چون در برخی کمیتهای قدیمی `.env`
> track بوده، پیش از `git checkout -f` بکاپ می‌شود و بعد از checkout برمی‌گردد.
> اگر اصلاً نباشد، از استکِ در حال اجرا (با خواندن label
> `com.docker.compose.project.working_dir` از کانتینر `cms_mysql`) کپی می‌شود تا
> `APP_KEY`/`DB_PASSWORD`/پورت‌های اختصاص‌داده‌شده (مثلاً `DB_PORT=3307`/`SITE_PORT=3002`)
> حفظ شوند؛ وگرنه از `.env.example` ساخته می‌شود.

## ۱) نصب Runner روی سرور (فقط یک‌بار)

### پیش‌نیازها
- Docker + Docker Compose v2 نصب است
- کاربر فعلی بدون sudo روی docker کار می‌کند:
  ```bash
  sudo usermod -aG docker $USER
  # logout/login مجدد، سپس:
  docker info
  ```

### مراحل
1. در GitLab: `repo → Settings → CI/CD → Runners` → **New project runner**
2. دکمهٔ registration token را کپی کنید (و `GitLab URL` instance خودتان را).
3. روی سرور (داخل فولدر رپو) اجرا کنید:
   ```bash
   bash scripts/setup-gitlab-runner.sh <GITLAB_URL> <REGISTER_TOKEN> [owner/repo]
   # مثال (GitLab.com):
   bash scripts/setup-gitlab-runner.sh "https://gitlab.com" "glrt-XXXX" myorg/ai_ismc_ir
   # مثال (self-hosted):
   bash scripts/setup-gitlab-runner.sh "https://gitlab.yourdomain.com" "glrt-XXXX" myorg/ai_ismc_ir
   ```
4. اسکریپت یک کاربر `gitlab-runner` می‌سازد، باینری را نصب می‌کند و
   سرویس systemd `gitlab-runner` را با **tag: `server52`** فعال می‌کند
   (این tag همان مقداری است که job `deploy` در `.gitlab-ci.yml` با آن درخواست اجرا می‌کند).
5. در GitLab: `Settings → CI/CD → Runners` — runner باید **آنلاین (green dot)** باشد.

### مدیریت runner
```bash
sudo systemctl status gitlab-runner
sudo journalctl -u gitlab-runner -f
sudo systemctl restart gitlab-runner
```

> ⚠️ چون executor = `shell` است، job با همان کاربری اجرا می‌شود که runner با آن
> اجرا می‌شود. در server52 گزینه `--user gitlab-runner` از `ExecStart` سرویس حذف
> شده (با آن، jobها خطای `prepare environment: exit status 1` روی `su` می‌دادند)،
> پس فعلاً jobها با **root** اجرا می‌شوند. کاربر جاری باید عضو گروه `docker`
> باشد و به محل `DEPLOY_DIR` و فایل `.env` آن دسترسی داشته باشد (روی server52:
> `.env` با مالک `root:gitlab-runner` و مود 640 است).

## ۲) Variables در GitLab (الزامی قبل از اولین deploy)

مسیر: `repo → Settings → CI/CD → Variables`

| نام | مقدار | Secret | Protected |
| :--- | :--- | :-: | :-: |
| `APP_KEY` | `base64:...` (تولید: `php -r 'echo "base64:".base64_encode(random_bytes(32)).PHP_EOL;'`) | ✅ | ✅ |
| `DB_PASSWORD` | رمز قوی ۱۶+ کاراکتر | ✅ | ✅ |
| `REVALIDATE_SECRET` | یک رشته تصادفی | ✅ | ✅ |
| `ADMIN_PASSWORD` | رمز قوی مدیر | ✅ | ✅ |
| `ADMIN_EMAIL` | `admin@yourdomain.com` | ❌ | ✅ |
| `SITE_URL` | `https://yourdomain.com` یا `http://<SERVER_IP>` | ❌ | ✅ |
| `ADMIN_URL` | `https://admin.yourdomain.com` یا `http://<SERVER_IP>:3000` | ❌ | ✅ |
| `PUBLIC_API_URL` | `https://api.yourdomain.com` یا `http://<SERVER_IP>:8000/api` | ❌ | ✅ |

> ✅ **Protected** فقط برای branch و tagها لازم است (Pipeline به‌جای Run دستی).
> مقادیر غیرمخفی می‌توانید `Masked` کنید؛ `APP_KEY`/`DB_PASSWORD` حتماً `Masked` باشند تا در logها دیده نشوند.

> ⚠️ **قانون طلایی:** `APP_KEY` و `DB_PASSWORD` فقط در **اولین** استقرار مؤثرند.
> Pipeline مقادیر موجود در `.env` سرور را فقط زمانی عوض می‌کند که خالی
> یا placeholder (`change_me*`) باشند؛ در ریدپلوی‌ها (redeploy) دست نمی‌زند.

## ۳) اجرای pipeline

- **خودکار:** هر push به `main` (default branch) → pipeline deploy ساخته می‌شود.
- **دستی:** `CI/CD → Pipelines → Run pipeline` (شاکهٔ دلخواه) — مثلاً بعد از `git revert` یا برای rollback.
- **Replay:** روی هر pipeline، دکمهٔ ↻ برای اجرای دوباره.

## ۴) رفتار deploy و Rollback

- هر deploy **idempotent** است: فقط imageهای تغییرکرده build می‌شوند
  (build cache compose) و `up -d` کانتینرهای عوض‌شده را جایگزین می‌کند.
  دیتابیس (volume `mysql_data`) دست نمی‌خورد.
- **Rollback فوری:**
  ```bash
  cd /home/saber/saberprojects/ai_ismc_ir   # DEPLOY_DIR — همان جایی که pipeline deploy کد را sync می‌کند
  git checkout <commit-قبلی>
  docker compose up -d --build
  ```
  یا آسان‌تر: روی commit قبلی **Run pipeline** دستی بزنید.
- اگر schema دیتابیس عوض شده باشد، rollback کد ممکن است با schema ناسازگار باشد —
  برای revert‌های سنگین از **backup دیتابیس** استفاده کنید.
- **Backup پیشنهادی (crontab روی سرور):**
  ```bash
  0 3 * * * docker compose -f /path/to/repo/docker-compose.yml exec -T mysql \
    mysqldump -uroot -p"$DB_PASSWORD" cms | gzip > /backups/cms-$(date +\%F).sql.gz
  ```

## ۵) Troubleshooting

| مشکل | راه‌حل |
| :--- | :--- |
| Runner در GitLab **offline** است | `sudo journalctl -u gitlab-runner -n 50`؛ معمولاً داکر بدون sudo فعال نیست یا tag `server52` متفاوت است |
| Pipeline ساخته نمی‌شود | Branch را چک کنید: workflow فقط روی **default branch** (یا Run دستی) اجرا می‌شود — `Settings → Repository → Default branch` |
| Job منتظر ماند (pending) | یعنی runnerِ online با tag `server52` نیست: `Settings → CI/CD → Runners` |
| deploy fail | در job → `Trace` لاگ کامل است + artifact `deploy-failure.log` (logs همهٔ compose) |
| smoke test سایت Fail شد | بیلد Next.js ممکن است ۱-۲ دقیقه طول بکشد؛ smoke test تا ۲ دقیقه retry می‌کند — اگر باز هم شکست خورد، `docker compose logs site` |
| CORS 403 روی دامنهٔ واقعی | مقادیر `SITE_URL`/`ADMIN_URL`/`PUBLIC_API_URL` دقیقاً باید با Origin مرورگر یکی باشند (http/https + domain + port). `FRONTEND_URL` هم به‌طور خودکار از `ADMIN_URL` در deploy sync می‌شود |
| guard: «bundle دامنه حاوی آدرس داخلی» | یعنی JS سرو‌شده از دامنه IP داخلی/`localhost:8000` دارد → مرورگرها CORS می‌گیرند. معمولا‌ً cache کهنهٔ HTML (reverse-proxy/CDN روی :80) یا build قدیمی است؛ `docker compose ps` را چک کنید و cache را flush کنید |
| خطای `APP_KEY` در trace | Variable `APP_KEY` در GitLab تعریف نشده یا `Protected` آن با نوع pipeline یکی نیست |
| دسترسی داکر | `sudo usermod -aG docker gitlab-runner` + `sudo systemctl restart gitlab-runner` |
