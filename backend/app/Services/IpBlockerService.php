<?php

namespace App\Services;

use App\Models\SecuritySetting;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

/**
 * سرویس مسدودسازی خودکار IP بعد از تعداد مشخصی شکست لاگین.
 * از cache برای ذخیره شمارنده شکست‌ها و زمان بان استفاده می‌کند.
 */
class IpBlockerService
{
    private const FAIL_COUNT_PREFIX = 'login_fail:';
    private const BLOCK_PREFIX = 'ip_block:';

    /**
     * بررسی اینکه آیا IP مسدود شده است یا نه
     */
    public function isBlocked(string $ip): bool
    {
        return Cache::has(self::BLOCK_PREFIX . $ip);
    }

    /**
     * دریافت زمان باقی‌مانده بان (ثانیه)
     */
    public function getBlockRemaining(string $ip): int
    {
        $startedAt = Cache::get(self::BLOCK_PREFIX . $ip);
        if (!$startedAt) return 0;

        $settings = $this->getSettings();
        return max(0, $settings->ip_block_duration * 60 - (time() - $startedAt));
    }

    /**
     * ثبت شکست لاگین و بررسی آیا IP باید مسدود شود
     * @return array{blocked: bool, attempts_remaining: int, block_duration: int}
     */
    public function recordFailure(string $ip): array
    {
        $settings = $this->getSettings();
        $key = self::FAIL_COUNT_PREFIX . $ip;
        $ttlMinutes = $settings->ip_block_duration;

        // خواندن وضعیت فعلی
        $data = Cache::get($key, ['count' => 0, 'first_at' => 0]);

        // اگر بازه زمانی گذشته، شمارنده رو ریست کن
        if ($data['first_at'] > 0 && (time() - $data['first_at']) > ($ttlMinutes * 60)) {
            $data = ['count' => 0, 'first_at' => 0];
        }

        // افزایش شمارنده
        $data['count']++;

        // اگر اولین شکست است، زمان شروع رو ثبت کن
        if ($data['count'] === 1) {
            $data['first_at'] = time();
        }

        // ذخیره با TTL
        Cache::put($key, $data, now()->addMinutes($ttlMinutes));

        // بررسی آیا آستانه رسیده
        if ($data['count'] >= $settings->ip_block_max_attempts) {
            $this->block($ip, $ttlMinutes);

            return [
                'blocked' => true,
                'attempts_remaining' => 0,
                'block_duration' => $ttlMinutes,
            ];
        }

        return [
            'blocked' => false,
            'attempts_remaining' => $settings->ip_block_max_attempts - $data['count'],
            'block_duration' => $ttlMinutes,
        ];
    }

    /**
     * ثبت ورود موفق — پاک کردن شمارنده شکست
     */
    public function recordSuccess(string $ip): void
    {
        Cache::forget(self::FAIL_COUNT_PREFIX . $ip);
    }

    /**
     * مسدود کردن IP برای مدت مشخص (دقیقه)
     */
    public function block(string $ip, int $durationMinutes): void
    {
        // ذخیره زمان شروع بان
        Cache::put(
            self::BLOCK_PREFIX . $ip,
            time(),
            now()->addMinutes($durationMinutes)
        );

        // لاگ هشدار سطح بالا
        Log::warning("🚨 IP BLOCKED: {$ip} has been blocked for {$durationMinutes} minutes due to repeated failed login attempts", [
            'ip' => $ip,
            'block_duration_minutes' => $durationMinutes,
            'alert_level' => 'CRITICAL',
        ]);

        // شمارنده شکست رو هم پاک کن
        Cache::forget(self::FAIL_COUNT_PREFIX . $ip);
    }

    /**
     * رفع مسدودیت IP (برای تست یا مدیریت دستی)
     */
    public function unblock(string $ip): void
    {
        Cache::forget(self::BLOCK_PREFIX . $ip);
        Cache::forget(self::FAIL_COUNT_PREFIX . $ip);
    }

    /**
     * دریافت تعداد شکست‌های فعلی IP
     */
    public function getFailCount(string $ip): int
    {
        return (int) Cache::get(self::FAIL_COUNT_PREFIX . $ip, 0);
    }

    /**
     * دریافت تنظیمات امنیتی از کش
     */
    private function getSettings(): SecuritySetting
    {
        return cache()->remember('security_settings', 60, function () {
            return SecuritySetting::getSettings();
        });
    }
}
