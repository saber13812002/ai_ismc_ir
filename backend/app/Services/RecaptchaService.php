<?php

namespace App\Services;

use App\Models\SecuritySetting;
use Illuminate\Support\Facades\Http;
use Illuminate\Validation\ValidationException;

class RecaptchaService
{
    private const VERIFY_URL = 'https://www.google.com/recaptcha/api/siteverify';

    /**
     * آیا بررسی کپچا فعال است؟
     * اول از دیتابیس، سپس از config
     */
    public function isEnabled(): bool
    {
        $settings = $this->getSettings();
        if ($settings) {
            return $settings->recaptcha_enabled && !empty($settings->recaptcha_secret_key);
        }
        return config('recaptcha.enabled') && !empty(config('recaptcha.secret_key'));
    }

    /**
     * بررسی توکن کپچا (reCAPTCHA v3)
     */
    public function verify(?string $token, ?string $ip = null): void
    {
        if (!$this->isEnabled()) {
            return;
        }

        if (empty($token)) {
            throw ValidationException::withMessages([
                'captcha_token' => ['لطفاً تأیید امنیتی (کپچا) را کامل کنید.'],
            ]);
        }

        $secretKey = $this->getSecretKey();
        $minScore = $this->getMinScore();

        $response = Http::asForm()
            ->timeout(5)
            ->post(self::VERIFY_URL, [
                'secret' => $secretKey,
                'response' => $token,
                'remoteip' => $ip,
            ]);

        $data = $response->json();

        $success = (bool) ($data['success'] ?? false);
        $score = (float) ($data['score'] ?? 0);

        if (!$success || $score < $minScore) {
            throw ValidationException::withMessages([
                'captcha_token' => ['تأیید امنیتی ناموفق بود. لطفاً دوباره تلاش کنید.'],
            ]);
        }
    }

    /**
     * دریافت کلید م_secret از دیتابیس یا config
     */
    private function getSecretKey(): string
    {
        $settings = $this->getSettings();
        if ($settings && $settings->recaptcha_secret_key) {
            return $settings->recaptcha_secret_key;
        }
        return config('recaptcha.secret_key', '');
    }

    /**
     * دریافت حداقل امتیاز از دیتابیس یا config
     */
    private function getMinScore(): float
    {
        $settings = $this->getSettings();
        if ($settings) {
            return (float) $settings->recaptcha_min_score;
        }
        return (float) config('recaptcha.min_score', 0.5);
    }

    /**
     * دریافت تنظیمات امنیتی از کش
     */
    private function getSettings(): ?SecuritySetting
    {
        return cache()->remember('security_settings', 60, function () {
            return SecuritySetting::first();
        });
    }
}
