<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->registerRateLimiters();
    }

    /**
     * محدودیت‌های نرخ درخواست (rate limiting) برای endpointهای حساس
     */
    private function registerRateLimiters(): void
    {
        // ورود — جلوگیری از brute force: ۵ تلاش در دقیقه به ازای هر IP + شناسه
        RateLimiter::for('login', function (Request $request) {
            $key = $request->ip().'|'.($request->input('identifier') ?? '');

            return Limit::perMinute(5)->by($key);
        });

        // تأیید کد دومرحله‌ای — جلوگیری از brute force روی کد ۶ رقمی
        RateLimiter::for('2fa', function (Request $request) {
            return Limit::perMinute(10)->by($request->ip());
        });

        // آپلود فایل — جلوگیری از مصرف منابع
        RateLimiter::for('upload', function (Request $request) {
            return Limit::perMinute(20)->by(
                $request->user()?->id ?: $request->ip()
            );
        });

        // پیش‌فرض کل API — ۱۲۰ درخواست در دقیقه به ازای هر کاربر/IP
        RateLimiter::for('api', function (Request $request) {
            return Limit::perMinute(120)->by(
                $request->user()?->id ?: $request->ip()
            );
        });
    }
}
