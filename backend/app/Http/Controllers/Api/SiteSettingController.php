<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\ForbiddenException;
use App\Http\Controllers\Controller;
use App\Http\Resources\SiteSettingResource;
use App\Models\SiteSetting;
use App\Services\FrontendRevalidationService;
use App\Support\AccessControl;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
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
        // فیلدهای custom_css و custom_js فقط مخصوص سوپرادمین (مدیر سیستم) هستند
        if (
            $request->has('custom_css') || $request->has('custom_js')
        ) {
            if (!$request->user()?->hasRole(AccessControl::ROLE_ADMIN)) {
                throw new ForbiddenException('ویرایش کد CSS/JS اختصاصی فقط برای سوپرادمین مجاز است.');
            }
        }

        $settings = SiteSetting::getSettings();
        Log::info('SiteSetting update: starting', [
            'settings_id' => $settings->id,
            'user_id' => $request->user()?->id,
            'input_keys' => array_keys($request->input()),
        ]);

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
            'custom_css' => 'nullable|string|max:20000',
            'custom_js' => 'nullable|string|max:50000',
            'services_title' => 'nullable|string|max:500',
            'services_subtitle' => 'nullable|string|max:500',
            'services_icon' => 'nullable|string|max:500',
            'services_body' => 'nullable|string',
            'ai_moderation_enabled' => 'nullable|boolean',
            'ai_moderation_master_prompt' => 'nullable|string|max:5000',
            'ai_related_articles_prompt' => 'nullable|string|max:5000',
            'ai_tag_suggestions_prompt' => 'nullable|string|max:5000',
            'ai_nightly_job_hour' => 'nullable|integer|min:0|max:23',
        ]);

        // فیلتر کردن category IDهای نامعتبر (حذف شده) به جای رد کردن کل درخواست
        $validCategoryIds = \App\Models\Category::pluck('id')->all();

        // hero_content category IDs
        if (isset($data['hero_content'])) {
            foreach (['lead_category_id', 'secondary_category_id'] as $catField) {
                if (isset($data['hero_content'][$catField]) && $data['hero_content'][$catField] !== null) {
                    if (!in_array((int) $data['hero_content'][$catField], $validCategoryIds)) {
                        Log::info('SiteSetting update: removing stale hero_content category', [
                            'field' => $catField, 'value' => $data['hero_content'][$catField],
                        ]);
                        $data['hero_content'][$catField] = null;
                    }
                }
            }
        }

        // featured_category_ids
        if (isset($data['featured_category_ids']) && is_array($data['featured_category_ids'])) {
            $original = $data['featured_category_ids'];
            $data['featured_category_ids'] = array_values(array_filter(
                $original,
                fn($id) => in_array((int) $id, $validCategoryIds)
            ));
            if ($data['featured_category_ids'] !== $original) {
                Log::info('SiteSetting update: filtered stale featured_category_ids', [
                    'original' => $original, 'filtered' => $data['featured_category_ids'],
                ]);
            }
        }

        Log::info('SiteSetting update: validated data', [
            'settings_id' => $settings->id,
            'data_keys' => array_keys($data),
            'data' => $data,
        ]);

        // مقادیر خالی یا فقط whitespace را به null تبدیل می‌کنیم
        foreach (['custom_css', 'custom_js', 'services_body', 'ai_moderation_master_prompt', 'ai_related_articles_prompt', 'ai_tag_suggestions_prompt'] as $field) {
            if (array_key_exists($field, $data) && is_string($data[$field]) && trim($data[$field]) === '') {
                $data[$field] = null;
            }
        }

        $result = $settings->update($data);
        Log::info('SiteSetting update: result', [
            'settings_id' => $settings->id,
            'result' => $result,
            'was_changed' => $settings->wasChanged(),
            'changed' => $settings->getChanges(),
        ]);

        Cache::forget('public:settings');
        Cache::forget('public:home');
        $this->revalidation->revalidate(['/']);

        return new SiteSettingResource($settings->fresh());
    }
}
