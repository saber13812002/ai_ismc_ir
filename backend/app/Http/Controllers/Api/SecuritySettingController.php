<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\SecuritySettingResource;
use App\Models\SecuritySetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

class SecuritySettingController extends Controller
{
    /**
     * نمایش تنظیمات امنیتی
     */
    public function show(): SecuritySettingResource
    {
        return new SecuritySettingResource(SecuritySetting::getSettings());
    }

    /**
     * بروزرسانی تنظیمات امنیتی
     */
    public function update(Request $request): JsonResponse
    {
        $settings = SecuritySetting::getSettings();

        $data = $request->validate([
            // Rate Limiting
            'login_rate_limit' => 'nullable|integer|min:1|max:100',
            'login_rate_decay' => 'nullable|integer|min:1|max:60',
            'twofa_rate_limit' => 'nullable|integer|min:1|max:100',
            'upload_rate_limit' => 'nullable|integer|min:1|max:200',
            'api_rate_limit' => 'nullable|integer|min:1|max:1000',

            // reCAPTCHA
            'recaptcha_enabled' => 'nullable|boolean',
            'recaptcha_site_key' => 'nullable|string|max:200',
            'recaptcha_secret_key' => 'nullable|string|max:200',
            'recaptcha_min_score' => 'nullable|numeric|min:0|max:1',
            'ip_block_max_attempts' => 'nullable|integer|min:2|max:50',
            'ip_block_duration' => 'nullable|integer|min:1|max:1440',
        ], [
            'login_rate_limit.integer' => 'مقدار نرخ ورود باید عدد باشد.',
            'login_rate_limit.min' => 'حداقل مقدار نرخ ورود ۱ است.',
            'login_rate_limit.max' => 'حداکثر مقدار نرخ ورود ۱۰۰ است.',
            'twofa_rate_limit.integer' => 'مقدار نرخ ۲FA باید عدد باشد.',
            'upload_rate_limit.integer' => 'مقدار نرخ آپلود باید عدد باشد.',
            'api_rate_limit.integer' => 'مقدار نرخ API باید عدد باشد.',
            'recaptcha_min_score' => 'امتیاز کپچا باید بین ۰ و ۱ باشد.',
        ]);

        // اگر کلید مخفی جدیدی ارسال نشده، قبلی را حفظ کن
        if (empty($data['recaptcha_secret_key']) || str_starts_with($data['recaptcha_secret_key'], '••••')) {
            unset($data['recaptcha_secret_key']);
        }

        $settings->update($data);

        // پاک کردن کش تنظیمات امنیتی
        Cache::forget('security_settings');

        return response()->json([
            'message' => 'تنظیمات امنیتی با موفقیت بروزرسانی شد.',
            'data' => new SecuritySettingResource($settings->fresh()),
        ]);
    }
}
