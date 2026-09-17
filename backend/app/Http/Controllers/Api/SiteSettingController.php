<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\SiteSettingResource;
use App\Models\SiteSetting;
use App\Services\FrontendRevalidationService;
use Illuminate\Support\Facades\Cache;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SiteSettingController extends Controller
{
    public function __construct(private FrontendRevalidationService $revalidation) {}
    public function show(): SiteSettingResource
    {
        return new SiteSettingResource(SiteSetting::getSettings());
    }

    public function update(Request $request): SiteSettingResource
    {
        $settings = SiteSetting::getSettings();

        $data = $request->validate([
            'site_name' => 'nullable|string|max:255',
            'logo' => 'nullable|string|max:255',
            'default_cover_image' => 'nullable|string|max:500',
            'favicon' => 'nullable|string|max:255',
            'description' => 'nullable|string|max:1000',
            'keywords' => 'nullable|string|max:500',
            'google_analytics_id' => 'nullable|string|max:50',
            'google_search_console' => 'nullable|string|max:100',
            'twitter_handle' => 'nullable|string|max:50',
            'facebook_url' => 'nullable|string|max:255',
            'instagram_url' => 'nullable|string|max:255',
            'telegram_url' => 'nullable|string|max:255',
            'footer_text' => 'nullable|string|max:500',
            'primary_color' => 'nullable|string|max:20',
            'hero_content' => 'nullable|array',
            'hero_content.title' => 'nullable|string|max:255',
            'hero_content.subtitle' => 'nullable|string|max:1000',
            'hero_content.button_label' => 'nullable|string|max:100',
            'hero_content.button_url' => 'nullable|string|max:500',
            'hero_content.pulse_title' => 'nullable|string|max:100',
            'hero_content.pulse_tag' => 'nullable|string|max:100',
            'featured_category_ids' => 'nullable|array|max:6',
            'featured_category_ids.*' => 'integer|exists:categories,id',
        ]);

        $settings->update($data);
        Cache::forget('public:settings');
        Cache::forget('public:home');
        $this->revalidation->revalidate(['/']);

        return new SiteSettingResource($settings);
    }
}
