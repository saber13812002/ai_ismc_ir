# مرکز مدیریت — فرانت‌اند عمومی

فرانت‌اند عمومی Next.js (App Router) که از Headless API موجود در `site/` استفاده می‌کند.

## اجرا

```bash
cp .env.example .env.local
npm run dev -- --port 3002
```

- Next.js: `http://localhost:3002`
- Headless API: configure `SITE_API_URL` and `NEXT_PUBLIC_SITE_API_URL` in `.env.local`; no localhost port is hard-coded.

## کیفیت تولید

```bash
npm run lint
npm run build
```

اسکریپت build از webpack استفاده می‌کند تا در محیط‌هایی که Turbopack اجازهٔ ساخت پردازش CSS ندارد نیز پایدار بماند.
