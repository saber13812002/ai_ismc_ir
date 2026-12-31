# ReadyDesign

When building, restyling, or scaffolding UI, load and follow
`readydesign-skill`. Do not invent components or colors.
Install with `npx readydesign-skill` or `npm install readydesign-skill`.

- Codex / Antigravity: `.agents/skills/readydesign-skill/SKILL.md`
- Claude Code: `.claude/skills/readydesign-skill/SKILL.md`
- Invoke: `/readydesign-skill` or `$readydesign-skill`


## قانون دائمی Git و دیپلوی (تصویب‌شده توسط کاربر — به‌روزرسانی: 2026-12-31)

این بخش **قانون دائمی** پروژه است. هر ایجنت/توسعه‌دهنده باید در شروع کار آن را بخواند و رعایت کند. جزئیات استقرار در [docs/DEPLOY.md](docs/DEPLOY.md) آمده است.

### ۱) GitHub فقط از روی سرور
- هرگز از ماشین محلی به GitHub push نکن (pull/commit/push — همه از سرور).
- همه‌ی pushها به GitHub از روی سرور `root@172.30.0.133` انجام شود:
  ```bash
  ssh root@172.30.0.133 "cd /home/saber/saberprojects/ai_ismc_ir && git fetch origin && git checkout -B main origin/main && git push github main"
  ```
- سرور remote‌ای به نام `github` دارد: `https://github.com/saber13812002/ai_ismc_ir.git`
- قبل از push، وضعیت GitHub را بررسی کن (`git ls-remote github main`).
- اگر GitHub واگرا شده بود (دارای کامیت‌هایی که در main نیستند)، بدون تأیید صریح کاربر force-push نکن؛ ابتدا وضعیت را گزارش بده.

### ۲) GitLab داخلی مستقیم
- GitLab داخلی (`origin`/`new-origin`) از داخل شبکه/سرور مستقیماً در دسترس است؛ همگام‌سازی مستقیم با آن مجاز و معمول است.
- **آدرس GitLab روی سرور:** `origin` = `https://git.ai.ismc.ir/common/website/ai_ismc_ir.git` (جایگزین http://172.30.0.133:81 شده — 2026-12-27). این دامنه روی سرور فقط با ورود `/etc/hosts` به `172.30.16.55` قابل دسترسی است.

### ۳) قانون طلایی: هیچ تغییری فقط روی سرور یا working tree نماند
- هر تغییر معتبر باید **همزمان روی هر دو remote** (GitLab و GitHub) push شود — هیچ‌گاه فقط روی سرور یا فقط روی working tree محلی باقی نماند.
- همه‌ی commitها باید پیام تمیز و توصیفی **Conventional Commit** داشته باشند (`feat:`، `fix:`، `docs:`، `chore:` و…).
- build/deploy روی `172.30.0.133` **همیشه از روی همان commit ثبت‌شده** انجام شود؛ هیچ کدی بدون commit ساخته/استقرار داده نشود.
- **هیچ فایل `tmp_*` (یا فایل موقت مشابه) در commitها نباشد** — فایل‌های موقت فقط محلی بمانند یا پاک شوند.

### ۴) چرخه‌ی استاندارد پس از هر تغییر
1. commit تمیز (Conventional Commit، بدون tmp_*)
2. push به GitLab مستقیم + push به GitHub از روی سرور (هر دو همزمان)
3. pull هم‌کامیت روی سرور `172.30.0.133` و build/recreate کانتینرهای متأثر
4. تست سلامت/endpointها و خواندن لاگ‌های پس از دیپلوی؛ رفع خطا و در صورت نیاز re-deploy
