<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * سرویس اطلاع‌رسانی تغییرات به سایت عمومی برای بازسازی sitemap.
 * از وب‌هوک امن (با رمز مشترک) استفاده می‌کند.
 */
class SitemapService
{
    private string $siteUrl;
    private string $secret;

    public function __construct()
    {
        $this->siteUrl = rtrim(config('app.site_url', env('SITE_URL', 'http://localhost:3001')), '/');
        $this->secret = config('app.sitemap_secret', env('SITEMAP_SECRET', ''));
    }

    /**
     * ارسال نوتیفیکیت به سایت عمومی برای بازسازی sitemap
     */
    public function notify(string $action = 'refresh'): bool
    {
        if (empty($this->secret)) {
            Log::debug('SitemapService: SITEMAP_SECRET تنظیم نشده — نوتیفیکیت ارسال نشد.');
            return false;
        }

        try {
            $response = Http::timeout(5)
                ->withHeaders(['Content-Type' => 'application/json'])
                ->post("{$this->siteUrl}/api/v1/webhooks/sitemap", [
                    'secret' => $this->secret,
                    'action' => $action,
                ]);

            if ($response->successful()) {
                Log::info("SitemapService: نوتیفیکیت با موفقیت ارسال شد (action: {$action})");
                return true;
            }

            Log::warning("SitemapService: پاسخ غیرمنتظره از سایت", [
                'status' => $response->status(),
                'body' => $response->body(),
            ]);
            return false;
        } catch (\Exception $e) {
            // خطا در ارتباط با سایت — مثلاً سایت خاموش است
            // این خطا جدی نیست چون sitemap هر ساعت رفرش خودکار دارد
            Log::debug("SitemapService: ارسال وب‌هوک ناموفق بود: {$e->getMessage()}");
            return false;
        }
    }
}
