#!/bin/bash
# راه‌اندازی سرور بک‌اند لاراول
# پورت از فایل .env خوانده می‌شود
cd "$(dirname "$0")"

PORT=$(grep "^SERVER_PORT=" .env | cut -d '=' -f2)
PORT=${PORT:-8000}

echo "🚀 راه‌اندازی سرور بک‌اند روی پورت $PORT"
php artisan serve --port="$PORT"
