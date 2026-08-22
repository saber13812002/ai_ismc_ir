#!/bin/sh
set -e

cd /var/www/html

# صبر برای آماده شدن دیتابیس
echo "⏳ صبر برای اتصال به دیتابیس..."
while ! mysqladmin ping -h "$DB_HOST" --silent 2>/dev/null; do
    sleep 2
done
echo "✅ دیتابیس آماده است."

# اجرای مایگریشن‌ها
echo "🔄 اجرای مایگریشن‌ها..."
php artisan migrate:fresh --seed --force || php artisan migrate --force

# اتصال استوریج عمومی برای آپلود تصاویر
php artisan storage:link

# پاک کردن کش
php artisan config:clear
php artisan cache:clear

# راه‌اندازی PHP-FPM
echo "🚀 راه‌اندازی سرور بک‌اند..."
exec php-fpm
