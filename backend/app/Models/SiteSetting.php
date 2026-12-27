<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SiteSetting extends Model
{
    protected $fillable = [
        'site_name', 'logo', 'default_cover_image', 'favicon', 'description', 'keywords',
        'google_analytics_id', 'google_search_console', 'twitter_handle',
        'facebook_url', 'instagram_url', 'telegram_url',
        'footer_text', 'primary_color',
        'hero_content', 'featured_category_ids',
        'custom_css', 'custom_js',
        'services_title', 'services_subtitle', 'services_icon', 'services_body',
        'ai_moderation_enabled', 'ai_moderation_master_prompt',
        'ai_related_articles_prompt', 'ai_tag_suggestions_prompt', 'ai_nightly_job_hour',
    ];

    protected function casts(): array
    {
        return [
            'hero_content' => 'array',
            'featured_category_ids' => 'array',
        ];
    }

    /**
     * دریافت تنظیمات سایت به صورت singleton
     */
    public static function getSettings(): self
    {
        $settings = self::orderBy('id')->first();

        if (!$settings) {
            $settings = self::create([
                'site_name' => 'سامانه مدیریت محتوا',
            ]);
        }

        // پاکسازی دفاعی: اگر چند ردیف وجود دارد (مثلاً از seed تکراری)،
        // فقط اولین ردیف را نگه می‌داریم تا از ناهماهنگی read/write جلوگیری شود.
        $extra = self::where('id', '!=', $settings->id)->get();
        if ($extra->isNotEmpty()) {
            \Illuminate\Support\Facades\Log::warning('SiteSetting: multiple rows found, cleaning up.', [
                'keep_id' => $settings->id,
                'remove_ids' => $extra->pluck('id')->all(),
            ]);
            $extra->each->delete();
        }

        return $settings;
    }
}
