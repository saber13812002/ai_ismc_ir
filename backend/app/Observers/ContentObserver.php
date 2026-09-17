<?php

namespace App\Observers;

use App\Models\Content;
use App\Services\FrontendRevalidationService;
use Illuminate\Support\Facades\Cache;

class ContentObserver
{
    public function __construct(private FrontendRevalidationService $revalidation) {}

    public function created(Content $content): void
    {
        $this->invalidate($content);
    }

    public function updated(Content $content): void
    {
        // A view counter update should never purge ISR/cache data or trigger a webhook.
        $meaningfulChanges = array_diff(
            array_keys($content->getChanges()),
            ['views_count', 'updated_at']
        );

        if (!$meaningfulChanges) {
            return;
        }

        $this->invalidate($content);
    }

    public function deleted(Content $content): void
    {
        $this->invalidate($content);
    }

    private function invalidate(Content $content): void
    {
        foreach ([
            'public:home',
            'public:contents',
            "public:content:{$content->slug}",
            'public:categories',
            'public:sitemap',
        ] as $cacheKey) {
            Cache::forget($cacheKey);
        }

        $paths = ['/', '/articles', '/search'];
        $paths[] = $content->type === 'صفحه'
            ? "/pages/{$content->slug}"
            : "/articles/{$content->slug}";

        if ($content->category?->slug) {
            $paths[] = "/categories/{$content->category->slug}";
        }

        $this->revalidation->revalidate($paths);
    }
}
