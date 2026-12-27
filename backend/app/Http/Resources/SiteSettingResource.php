<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SiteSettingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'site_name' => $this->site_name,
            'logo' => $this->logo,
            'default_cover_image' => $this->default_cover_image,
            'favicon' => $this->favicon,
            'description' => $this->description,
            'keywords' => $this->keywords,
            'google_analytics_id' => $this->google_analytics_id,
            'google_search_console' => $this->google_search_console,
            'twitter_handle' => $this->twitter_handle,
            'facebook_url' => $this->facebook_url,
            'instagram_url' => $this->instagram_url,
            'telegram_url' => $this->telegram_url,
            'footer_text' => $this->footer_text,
            'primary_color' => $this->primary_color,
            'hero_content' => $this->hero_content,
            'featured_category_ids' => $this->featured_category_ids ?? [],
            'custom_css' => $this->custom_css,
            'custom_js' => $this->custom_js,
            'services_title' => $this->services_title,
            'services_subtitle' => $this->services_subtitle,
            'services_icon' => $this->services_icon,
            'services_body' => $this->services_body,
            'ai_moderation_enabled' => $this->ai_moderation_enabled,
            'ai_moderation_master_prompt' => $this->ai_moderation_master_prompt,
            'updated_at' => $this->updated_at,
        ];
    }
}
