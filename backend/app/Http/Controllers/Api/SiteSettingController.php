<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\SiteSettingResource;
use App\Models\SiteSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SiteSettingController extends Controller
{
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
        ]);

        $settings->update($data);

        return new SiteSettingResource($settings);
    }
}
