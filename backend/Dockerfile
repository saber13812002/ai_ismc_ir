FROM php:8.4-fpm-alpine

RUN apk add --no-cache \
    git curl libpng-dev libwebp-dev libjpeg-turbo-dev freetype-dev oniguruma-dev libxml2-dev libzip-dev zip unzip mysql-client

# GD با پشتیبانی WebP/JPEG/Freetype برای بهینه‌سازی تصویر
RUN docker-php-ext-configure gd --with-freetype --with-jpeg --with-webp \
    && docker-php-ext-install pdo_mysql mbstring exif pcntl bcmath gd zip

# افزایش سقف آپلود برای تصاویر سنگین (فایل اصلی همیشه نگه‌داری می‌شود)
RUN { \
    echo 'upload_max_filesize=12M'; \
    echo 'post_max_size=14M'; \
    echo 'memory_limit=256M'; \
  } > /usr/local/etc/php/conf.d/zz-upload.ini

COPY --from=composer:latest /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

COPY . .

RUN composer install --no-interaction --optimize-autoloader 2>/dev/null || true

RUN chown -R www-data:www-data /var/www/html
RUN chmod -R 755 /var/www/html/storage
RUN chmod -R 755 /var/www/html/bootstrap/cache

COPY entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh

ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
