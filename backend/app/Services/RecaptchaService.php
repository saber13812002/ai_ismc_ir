<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Validation\ValidationException;

class RecaptchaService
{
    private const VERIFY_URL = 'https://www.google.com/recaptcha/api/siteverify';

    /**
     * آیا بررسی کپچا فعال است؟
     */
    public function isEnabled(): bool
    {
        return config('recaptcha.enabled') && !empty(config('recaptcha.secret_key'));
    }

    /**
     * بررسی توکن کپچا (reCAPTCHA v3).
     * اگر کپچا فعال باشد و توکن نامعتبر/ناموجود باشد، خطای اعتبارسنجی فارسی پرتاب می‌شود.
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

        $response = Http::asForm()
            ->timeout(5)
            ->post(self::VERIFY_URL, [
                'secret' => config('recaptcha.secret_key'),
                'response' => $token,
                'remoteip' => $ip,
            ]);

        $data = $response->json();

        $success = (bool) ($data['success'] ?? false);
        $score = (float) ($data['score'] ?? 0);
        $minScore = (float) config('recaptcha.min_score', 0.5);

        if (!$success || $score < $minScore) {
            throw ValidationException::withMessages([
                'captcha_token' => ['تأیید امنیتی ناموفق بود. لطفاً دوباره تلاش کنید.'],
            ]);
        }
    }
}
