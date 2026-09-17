<?php

namespace App\Providers;

use App\Models\SecuritySetting;
use App\Models\Content;
use App\Observers\ContentObserver;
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
        Content::observe(ContentObserver::class);
        $this->registerRateLimiters();
    }

    /**
     * محدودیت‌های نرخ درخواست (rate limiting) — خواندن از دیتابیس
     */
    private function registerRateLimiters(): void
    {
        // ورود — جلوگیری از brute force
        RateLimiter::for('login', function (Request $request) {
            $settings = $this->getSecuritySettings();
            $key = $request->ip().'|'.($request->input('identifier') ?? '');

            return Limit::perMinutes(
                $settings->login_rate_decay,
                $settings->login_rate_limit
            )->by($key);
        });

        // تأیید کد دومرحله‌ای
        RateLimiter::for('2fa', function (Request $request) {
            $settings = $this->getSecuritySettings();

            return Limit::perMinute($settings->twofa_rate_limit)->by($request->ip());
        });

        // آپلود فایل
        RateLimiter::for('upload', function (Request $request) {
            $settings = $this->getSecuritySettings();

            return Limit::perMinute($settings->upload_rate_limit)->by(
                $request->user()?->id ?: $request->ip()
            );
        });

        // پیش‌فرض کل API
        RateLimiter::for('api', function (Request $request) {
            $settings = $this->getSecuritySettings();

            return Limit::perMinute($settings->api_rate_limit)->by(
                $request->user()?->id ?: $request->ip()
            );
        });
    }

    /**
     * دریافت تنظیمات امنیتی از دیتابیس (با کش)
     */
    private function getSecuritySettings(): SecuritySetting
    {
        return cache()->remember('security_settings', 60, function () {
            return SecuritySetting::getSettings();
        });
    }
}
