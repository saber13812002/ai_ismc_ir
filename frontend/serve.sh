#!/bin/bash
# راه‌اندازی سرور فرانت‌اند نکست‌جی‌اس
# پورت از فایل .env.local خوانده می‌شود (پیش‌فرض 3000)
cd "$(dirname "$0")"

PORT=$(grep "^PORT=" .env.local 2>/dev/null | cut -d '=' -f2)
PORT=${PORT:-3000}

echo "🚀 راه‌اندازی سرور فرانت‌اند روی پورت $PORT"
npx next dev --port "$PORT"
