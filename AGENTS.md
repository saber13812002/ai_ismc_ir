# ReadyDesign

When building, restyling, or scaffolding UI, load and follow
`readydesign-skill`. Do not invent components or colors.
Install with `npx readydesign-skill` or `npm install readydesign-skill`.

- Codex / Antigravity: `.agents/skills/readydesign-skill/SKILL.md`
- Claude Code: `.claude/skills/readydesign-skill/SKILL.md`
- Invoke: `/readydesign-skill` or `$readydesign-skill`


## قانون دیپلوی (تصویب‌شده توسط کاربر — 2026-12-27)

**GitHub را از روی سرور پوش کن.** هرگز از این ماشین محلی به GitHub پوش نکن.
همه‌ی pushها به GitHub باید از روی سرور `root@172.30.0.133` انجام شود:

```bash
ssh root@172.30.0.133 "cd /home/saber/saberprojects/ai_ismc_ir && git fetch origin && git checkout -B main origin/main && git push github main"
```

- سرور remote‌ای به نام `github` دارد: https://github.com/saber13812002/ai_ismc_ir.git
- قبل از push، وضعیت GitHub را بررسی کن (`git ls-remote github main`).
- اگر GitHub واگرا شده بود (دارای کامیت‌هایی که در main نیستند)، بدون تأیید صریح کاربر force-push نکن؛ ابتدا وضعیت را گزارش بده.
- این قانون شامل push به GitLab (`origin`/`new-origin`) هم می‌شود که از همان جریان عادی push کاربر انجام می‌شود.

- **همزمان هر دو remote را پوش کن:** هر بار که پوش می‌شود، هم GitHub و هم GitLab به‌روزرسانی شوند — از روی سرور: `git push github main` و `git push origin main`.
- **آدرس GitLab روی سرور:** `origin` = `https://git.ai.ismc.ir/common/website/ai_ismc_ir.git` (جایگزین http://172.30.0.133:81 شده — 2026-12-27). این دامنه روی سرور فقط با ورود `/etc/hosts` به `172.30.16.55` قابل دسترسی است.
