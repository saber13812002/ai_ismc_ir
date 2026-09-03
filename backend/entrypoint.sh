#!/bin/sh
set -e

if [ -z "$APP_KEY" ]; then
  echo "APP_KEY خالی است؛ کلید را فقط از environment کانتینر بدهید." >&2
  exit 1
fi

cd /var/www/html

echo "⏳ صبر برای اتصال به دیتابیس..."
while ! mysqladmin ping -h "$DB_HOST" --silent 2>/dev/null; do
    sleep 2
done
echo "✅ دیتابیس آماده است."

php artisan package:discover --ansi --no-interaction >/dev/null 2>&1 || true

if [ "${RUN_MIGRATIONS:-true}" = "true" ]; then
    echo "🔄 اجرای مایگریشن‌ها..."
    php artisan migrate --force
fi

if [ "${RUN_SEED:-false}" = "true" ]; then
    echo "🌱 اجرای سیدرها..."
    php artisan db:seed --force
fi

echo "🔐 همگام‌سازی نقش‌ها و دسترسی‌ها..."
php artisan permissions:sync --no-interaction

php artisan storage:link --force 2>/dev/null || php artisan storage:link || true

php artisan config:cache
php artisan route:cache || true
php artisan view:cache || true
php artisan permission:cache-reset 2>/dev/null || true

chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache 2>/dev/null || true

echo "🚀 راه‌اندازی سرور بک‌اند..."
exec php-fpm
