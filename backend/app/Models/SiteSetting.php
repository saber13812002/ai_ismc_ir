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
        return self::first() ?? self::create([
            'site_name' => 'سامانه مدیریت محتوا',
        ]);
    }
}
