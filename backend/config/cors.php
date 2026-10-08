<?php

$frontendUrl = env('FRONTEND_URL', 'http://localhost:3000');
$frontendPort = env('FRONTEND_PORT', '3000');
$siteUrl = env('SITE_URL', 'http://localhost:3001');
$sitePort = env('SITE_PORT', '3001');
$serverPort = env('SERVER_PORT', '8000');

// Originهای اضافی خارج از چرخهٔ معمول (کاما-جدا) — مثلاً دامنه‌های موقت
// یا زیردامنه‌هایی که هنوز در FRONTEND_URL/SITE_URL تعریف نشده‌اند.
// نمونه: CORS_EXTRA_ORIGINS=https://preview.example.com,https://staging.admin.example.com
$extraOrigins = array_filter(array_map('trim', explode(',', (string) env('CORS_EXTRA_ORIGINS', ''))));

return [

    'paths' => ['api/*', 'sanctum/csrf-cookie', 'login', 'logout'],

    'allowed_methods' => ['*'],

    'allowed_origins' => array_values(array_filter(array_unique(array_merge([
        $frontendUrl,
        $siteUrl,
        "http://localhost:{$frontendPort}",
        "http://127.0.0.1:{$frontendPort}",
        "http://localhost:{$sitePort}",
        "http://127.0.0.1:{$sitePort}",
        "http://localhost:{$serverPort}",
        "http://127.0.0.1:{$serverPort}",
    ], $extraOrigins)))),

    // هر زیردامنه‌ای از ai.ismc.ir (admin./site./api./...) بدون نیاز به
    // تغییر .env و rebuild مجاز است — این باعث می‌شود تغییر دامنهٔ پنل
    // دیگر خطای CORS مکرر نسازد.
    'allowed_origins_patterns' => [
        '/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/',
        '/^https?:\/\/([\w-]+\.)*ai\.ismc\.ir(:\d+)?$/i',
    ],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    'supports_credentials' => true,

];
