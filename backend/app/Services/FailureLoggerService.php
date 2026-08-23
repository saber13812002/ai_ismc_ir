<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

/**
 * لاگ هشدار برای 401های مکرر از یک IP.
 * اگر یک IP بیش از تعداد مشخصی 401 در بازه زمانی معین بدهد، لاگ هشدار ثبت می‌شود.
 */
class FailureLoggerService
{
    private const CACHE_PREFIX = 'auth_fail_log:';
    private const ALERT_THRESHOLD = 10;     // آستانه هشدار: ۱۰ شکست
    private const WINDOW_MINUTES = 15;      // بازه زمانی: ۱۵ دقیقه

    /**
     * ثبت یک شکست احراز هویت و بررسی نیاز به لاگ هشدار
     */
    public function recordFailure(string $ip, ?string $identifier = null, string $reason = 'invalid_credentials'): void
    {
        $key = self::CACHE_PREFIX . $ip;
        $count = (int) Cache::get($key, 0) + 1;
        Cache::put($key, $count, now()->addMinutes(self::WINDOW_MINUTES));

        // لاگ هر شکست (سطح info)
        Log::info('Authentication failure', [
            'ip' => $ip,
            'identifier' => $identifier,
            'reason' => $reason,
            'attempt_number' => $count,
            'window_minutes' => self::WINDOW_MINUTES,
        ]);

        // بررسی آیا آستانه هشدار رسیده
        if ($count === self::ALERT_THRESHOLD) {
            $this->logAlert($ip, $count, $identifier);
        }

        // اگر از آستانه رد شده، هر ۵ تلاش یکبار هشدار بده
        if ($count > self::ALERT_THRESHOLD && ($count % 5) === 0) {
            $this->logAlert($ip, $count, $identifier);
        }
    }

    /**
     * ثبت لاگ هشدار سطح بالا
     */
    private function logAlert(string $ip, int $count, ?string $identifier): void
    {
        Log::warning("🚨 REPEATED AUTH FAILURES: IP {$ip} has {$count} failed attempts in " . self::WINDOW_MINUTES . " minutes", [
            'ip' => $ip,
            'total_failures' => $count,
            'window_minutes' => self::WINDOW_MINUTES,
            'last_identifier' => $identifier,
            'alert_level' => $count >= 20 ? 'CRITICAL' : ($count >= 10 ? 'WARNING' : 'INFO'),
        ]);
    }

    /**
     * دریافت تعداد شکست‌های اخیر یک IP
     */
    public function getFailureCount(string $ip): int
    {
        return (int) Cache::get(self::CACHE_PREFIX . $ip, 0);
    }

    /**
     * پاک کردن شمارنده (بعد از ورود موفق)
     */
    public function clearFailures(string $ip): void
    {
        Cache::forget(self::CACHE_PREFIX . $ip);
    }
}
