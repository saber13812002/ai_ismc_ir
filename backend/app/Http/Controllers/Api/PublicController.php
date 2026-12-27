<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ContentResource;
use App\Http\Resources\CategoryResource;
use App\Http\Resources\MenuItemResource;
use App\Http\Resources\SiteSettingResource;
use App\Http\Resources\TagResource;
use App\Models\Category;
use App\Models\Content;
use App\Models\DailyPick;
use App\Models\MenuItem;
use App\Models\PageView;
use App\Models\SiteSetting;
use App\Models\Tag;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicController extends Controller
{
    /**
     * فقط محتواهای منتشر شده برای سایت عمومی
     */
    public function publishedContents(Request $request)
    {
        // صفحه‌های اختصاصی (type=صفحه) در لیست‌های عمومی نمایش داده نمی‌شوند
        // و آدرس مستقل خودشان را دارند (/page/slug)
        $query = Content::published()
            ->with(['author', 'category', 'tags', 'attachments'])
            ->where('type', '!=', 'صفحه')
            ->whereNotNull('published_at')
            ->orderBy('published_at', 'desc');

        if ($search = $request->get('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('excerpt', 'like', "%{$search}%")
                  ->orWhere('body', 'like', "%{$search}%");
            });
        }

        if ($categoryId = $request->get('category_id')) {
            $query->where('category_id', $categoryId);
        }

        if ($type = $request->get('type')) {
            $query->where('type', $type);
        }

        if ($tagId = $request->get('tag_id')) {
            $query->whereHas('tags', fn($q) => $q->where('tags.id', $tagId));
        }

        $perPage = min((int) $request->get('per_page', 12), 50);
        $contents = $query->paginate($perPage);

        return ContentResource::collection($contents);
    }

    /** Public, versioned article index with Laravel's standard paginator meta. */
    public function publishedArticles(Request $request)
    {
        return $this->publishedContents($request);
    }

    /**
     * Contract consumed by the Next.js App Router frontend.
     * It is deliberately separate from the legacy /api/public endpoints so
     * existing clients keep their original response shapes.
     */
    public function homeV1(Request $request): JsonResponse
    {
        $contents = Content::published()
            ->with(['author', 'category', 'tags'])
            ->where('type', '!=', 'صفحه')
            ->whereNotNull('published_at')
            ->orderByDesc('published_at')
            ->limit(12)
            ->get();

        $categories = Category::where('is_active', true)
            ->whereNull('parent_id')
            ->withCount(['contents' => fn ($query) => $query->published()->whereNotNull('published_at')])
            ->orderBy('name')
            ->get();

        $settings = SiteSetting::getSettings();
        $featuredCategoryIds = collect($settings->featured_category_ids ?? [])->map(fn ($id) => (int) $id);
        
        $allFeaturedCats = Category::where('is_active', true)
            ->whereIn('id', $featuredCategoryIds)
            ->withCount(['contents' => fn ($query) => $query->published()->whereNotNull('published_at')])
            ->get();

        $featuredCategories = $featuredCategoryIds
            ->map(fn (int $id) => $allFeaturedCats->firstWhere('id', $id))
            ->filter()
            ->values();

        $publishedPageSlugs = Content::published()
            ->where('type', 'صفحه')
            ->whereNotNull('published_at')
            ->pluck('slug');

        $menus = MenuItem::where('is_active', true)
            ->whereNull('parent_id')
            ->where('location', 'main')
            ->with('children')
            ->orderBy('sort_order')
            ->get()
            // Do not expose legacy CMS URLs that have no matching public route.
            ->filter(function (MenuItem $menu) use ($publishedPageSlugs) {
                if ($menu->type === 'external') {
                    return true;
                }

                $path = trim((string) parse_url($menu->url, PHP_URL_PATH), '/');
                return in_array($path, ['', 'articles', 'search', 'bookmarks'], true)
                    || $publishedPageSlugs->contains($path);
            })
            ->values();

        $settings = SiteSetting::getSettings();
        $heroConfig = $settings->hero_content ?? [];
        $leadCatId = !empty($heroConfig['lead_category_id']) ? (int) $heroConfig['lead_category_id'] : null;
        $secondaryCatId = !empty($heroConfig['secondary_category_id']) ? (int) $heroConfig['secondary_category_id'] : null;

        // مقاله اصلی (لید بزرگ)
        $leadQuery = Content::published()
            ->with(['author', 'category', 'tags'])
            ->where('type', '!=', 'صفحه')
            ->whereNotNull('published_at')
            ->orderByDesc('published_at');

        if ($leadCatId) {
            $leadQuery->where('category_id', $leadCatId);
        }

        $leadStory = $leadQuery->first();

        // مقالات مکمل (ستون سمت چپ - ۴ مقاله)
        $secondaryQuery = Content::published()
            ->with(['author', 'category', 'tags'])
            ->where('type', '!=', 'صفحه')
            ->whereNotNull('published_at')
            ->orderByDesc('published_at');

        if ($leadStory) {
            $secondaryQuery->where('id', '!=', $leadStory->id);
        }

        if ($secondaryCatId) {
            $secondaryQuery->where('category_id', $secondaryCatId);
        }

        $secondaryStories = $secondaryQuery->limit(4)->get();

        // ترکیب داستان‌های ویژه (لید + ۴ مکمل)
        $featuredList = collect();
        if ($leadStory) {
            $featuredList->push($leadStory);
        }
        foreach ($secondaryStories as $s) {
            $featuredList->push($s);
        }

        $featured = $featuredList->values();

        // باکس «نبض امروز»: برای هر تب، آخرین پستی که ادمین تیک خورده
        // (بزرگترین timestamp)؛ اگر پستی تیک نخورده باشد، جدیدترین پست؛
        // اگر اصلاً پست منتشرشده‌ای نباشد، article = null
        $pulse = $this->buildPulseBlock($contents, $request);

        return response()->json([
            'data' => [
                'contents' => ContentResource::collection($contents)->resolve($request),
                'featured' => ContentResource::collection($featured)->resolve($request),
                'categories' => CategoryResource::collection($categories)->resolve($request),
                'menus' => MenuItemResource::collection($menus)->resolve($request),
                'settings' => (new SiteSettingResource($settings))->resolve($request),
                'home' => [
                    'hero_content' => $settings->hero_content,
                    'featured_categories' => CategoryResource::collection($featuredCategories)->resolve($request),
                    'pulse' => $pulse,
                ],
            ],
        ]);
    }

    /**
     * ساخت بلوک «نبض امروز» برای چهار تب
     *
     * - هر تب: آخرین پست منتشرشده‌ای که تیک آن تب روی آن زده شده
     *   (پست با بزرگترین timestamp مربوطه — یعنی آخرین انتخاب ادمین)
     * - اگر پستی تیک نخورده باشد: جدیدترین پست منتشرشده (فال‌بک)
     * - اگر هیچ پست منتشرشده‌ای نباشد: article = null و has_content = false
     */
    private function buildPulseBlock($contents, Request $request): array
    {
        $firstArticle = $contents->first();

        $pulse = ['has_content' => $firstArticle !== null];

        foreach (Content::PULSE_FIELDS as $field => $meta) {
            $article = $firstArticle;

            $tagged = Content::published()
                ->with(['author', 'category'])
                ->where('type', '!=', 'صفحه')
                ->whereNotNull('published_at')
                ->whereNotNull($field)
                ->orderByDesc($field)
                ->first();

            if ($tagged) {
                $article = $tagged;
            }

            $pulse[$meta['tab']] = $article
                ? (new ContentResource($article))->resolve($request)
                : null;
        }

        return $pulse;
    }

    public function categoryArchiveV1(Request $request, string $slug): JsonResponse
    {
        $category = Category::where('is_active', true)->where('slug', $slug)->first();

        if (! $category) {
            return response()->json(['message' => 'دسته‌بندی یافت نشد.'], 404);
        }

        $contents = Content::published()
            ->with(['author', 'category', 'tags'])
            ->where('type', '!=', 'صفحه')
            ->whereNotNull('published_at')
            ->where('category_id', $category->id)
            ->orderByDesc('published_at')
            ->get();

        return response()->json(['data' => [
            'category' => (new CategoryResource($category))->resolve($request),
            'contents' => ContentResource::collection($contents)->resolve($request),
        ]]);
    }

    public function dossierBySlug(Request $request, string $slug): JsonResponse
    {
        // جست‌وجوی دسته‌بندی یا موضوع مرتبط با پرونده
        $category = Category::where('slug', $slug)->first();

        // دریافت مقالات مرتبط یا تمام مقالات شاخص در صورت عدم وجود دسته‌بندی خاص
        $contentsQuery = Content::published()
            ->with(['author', 'category', 'tags'])
            ->where('type', '!=', 'صفحه')
            ->whereNotNull('published_at')
            ->orderByDesc('published_at');

        if ($category) {
            $contentsQuery->where('category_id', $category->id);
        }

        $contents = $contentsQuery->limit(24)->get();

        $dossierTitle = $category ? "پروندهٔ ویژه: {$category->name}" : "پروندهٔ تحریریه‌ای: " . str_replace('-', ' ', $slug);
        $dossierDescription = $category->description ?? "مجموعه‌ای از روایات، گزارش‌ها و تحلیل‌های عمیق تحریریهٔ مرکز مدیریت پیرامون این موضوع.";

        $dossier = [
            'id' => $category->id ?? 1,
            'title' => $dossierTitle,
            'subtitle' => 'روایتی چندوجهی از مسائل کلیدی و تحولات روز',
            'slug' => $slug,
            'description' => $dossierDescription,
            'editor_note' => 'در این پرونده، تحریریهٔ مرکز مدیریت با نگاهی تحلیلی و ریشه‌ای به ابعاد مختلف این موضوع پرداخته است. هدف ما ارائهٔ تصویری جامع، مستند و تأمل‌برانگیز برای خوانندگان دغدغه‌مند است.',
            'cover_image' => $contents->first()?->cover_image ?? $category?->image ?? '/images/dossier-hero.jpg',
        ];

        return response()->json(['data' => [
            'dossier' => $dossier,
            'contents' => ContentResource::collection($contents)->resolve($request),
        ]]);
    }

    public function tagArchiveV1(Request $request, string $slug): JsonResponse
    {
        $tag = Tag::where('slug', $slug)->first();

        if (! $tag) {
            return response()->json(['message' => 'کلیدواژه یافت نشد.'], 404);
        }

        $contents = Content::published()
            ->with(['author', 'category', 'tags'])
            ->where('type', '!=', 'صفحه')
            ->whereNotNull('published_at')
            ->whereHas('tags', fn ($query) => $query->whereKey($tag->id))
            ->orderByDesc('published_at')
            ->get();

        return response()->json(['data' => [
            'tag' => (new TagResource($tag))->resolve($request),
            'contents' => ContentResource::collection($contents)->resolve($request),
        ]]);
    }

    public function searchV1(Request $request): JsonResponse
    {
        $query = trim((string) $request->query('q', ''));
        $contents = Content::published()
            ->with(['author', 'category', 'tags'])
            ->where('type', '!=', 'صفحه')
            ->whereNotNull('published_at')
            ->when($query !== '', fn ($builder) => $builder->where(fn ($nested) => $nested
                ->where('title', 'like', "%{$query}%")
                ->orWhere('excerpt', 'like', "%{$query}%")
                ->orWhere('body', 'like', "%{$query}%")))
            ->orderByDesc('published_at')
            ->limit(48)
            ->get();

        return response()->json(['data' => [
            'query' => $query,
            'contents' => ContentResource::collection($contents)->resolve($request),
        ]]);
    }

    /**
     * نمایش یک محتوای منتشر شده
     */
    public function showPublished(string $slug)
    {
        // فقط مقاله/خبر — صفحه‌های اختصاصی از /page/slug قابل دسترسی هستند
        $content = Content::published()
            ->with(['author', 'category', 'tags', 'attachments'])
            ->where('type', '!=', 'صفحه')
            ->where('slug', $slug)
            ->whereNotNull('published_at')
            ->first();

        if (!$content) {
            return response()->json([
                'message' => 'محتوا یافت نشد.',
            ], 404);
        }

        // Get approved related articles
        $relatedArticles = $this->getApprovedRelatedArticles($content);

        $resource = new ContentResource($content);
        $data = $resource->resolve(request());
        $data['related_articles'] = $relatedArticles;

        return response()->json(['data' => $data]);
    }

    /**
     * Get approved related articles for a content
     */
    private function getApprovedRelatedArticles(Content $content): array
    {
        $suggestions = \App\Models\ContentSuggestion::approved()
            ->where('content_id', $content->id)
            ->where('type', 'related_article')
            ->where('suggested_type', 'content')
            ->get();

        return $suggestions->map(function ($suggestion) {
            $related = $suggestion->getSuggestedContent();
            if (!$related) return null;

            $related->loadMissing('author', 'category');

            return [
                'id' => $related->id,
                'title' => $related->title,
                'slug' => $related->slug,
                'excerpt' => $related->excerpt,
                'cover_image' => $related->cover_image,
                'published_at' => $related->published_at,
                'reading_time' => $related->reading_time,
                'category' => $related->category ? [
                    'id' => $related->category->id,
                    'name' => $related->category->name,
                    'slug' => $related->category->slug,
                ] : null,
                'author' => $related->author ? [
                    'id' => $related->author->id,
                    'name' => $related->author->name,
                ] : null,
            ];
        })->filter()->values()->all();
    }

    /**
     * API endpoint for related articles
     */
    public function relatedArticles(string $slug): \Illuminate\Http\JsonResponse
    {
        $content = Content::published()
            ->where('slug', $slug)
            ->whereNotNull('published_at')
            ->first();

        if (!$content) {
            return response()->json(['message' => 'محتوا یافت نشد.'], 404);
        }

        $relatedArticles = $this->getApprovedRelatedArticles($content);

        return response()->json(['data' => $relatedArticles]);
    }

    /**
     * نمایش یک صفحه اختصاصی (type=صفحه) با slug
     */
    public function pageBySlug(string $slug)
    {
        $page = Content::published()
            ->where('type', 'صفحه')
            ->where('slug', $slug)
            ->whereNotNull('published_at')
            ->first();

        if (!$page) {
            return response()->json([
                'message' => 'صفحه یافت نشد.',
            ], 404);
        }

        return new ContentResource($page);
    }

    /**
     * فهرست همه صفحه‌های اختصاصی منتشر شده (برای sitemap و منو)
     */
    public function publishedPages(Request $request)
    {
        $perPage = min((int) $request->get('per_page', 50), 100);

        $pages = Content::published()
            ->where('type', 'صفحه')
            ->whereNotNull('published_at')
            ->orderBy('published_at', 'desc')
            ->paginate($perPage);

        return ContentResource::collection($pages);
    }

    /**
     * ثبت بازدید یک محتوا (جلوگیری از شمارش تکراری بر اساس IP در بازه ۲۴ ساعته)
     */
    public function trackView(Request $request, string $slug): JsonResponse
    {
        $content = Content::published()->where('slug', $slug)->first();

        if (!$content) {
            return response()->json([
                'message' => 'محتوا یافت نشد.',
            ], 404);
        }

        $ip = $request->ip();

        // بررسی: آیا همین IP قبلاً در ۲۴ ساعت اخیر این محتوا را دیده؟
        $recentView = PageView::where('content_id', $content->id)
            ->where('ip_address', $ip)
            ->where('created_at', '>=', now()->subHours(24))
            ->exists();

        if ($recentView) {
            return response()->json([
                'message' => 'بازدید قبلاً ثبت شده است.',
                'views_count' => $content->views_count,
            ]);
        }

        PageView::create([
            'content_id' => $content->id,
            'ip_address' => $ip,
            'user_agent' => $request->userAgent(),
            'referer' => $request->header('referer'),
            'session_id' => session()->getId(),
        ]);

        $content->increment('views_count');

        return response()->json([
            'message' => 'بازدید ثبت شد.',
            'views_count' => $content->fresh()->views_count,
        ]);
    }

    /**
     * ثبت واکنش تحریریه‌ای به یک مقاله (بهینه‌سازی شده با کش بدون افزایش حجم دیتابیس)
     */
    public function react(Request $request, string $slug): JsonResponse
    {
        $content = Content::published()->where('slug', $slug)->first();

        if (!$content) {
            return response()->json([
                'message' => 'محتوا یافت نشد.',
            ], 404);
        }

        $validated = $request->validate([
            'type' => 'required|string|in:thoughtful,inspiring,informative',
        ]);

        $ip = $request->ip();
        $newType = $validated['type'];
        $cacheKey = "react_ip_{$content->id}_{$ip}";

        // دریافت رای قبلی این IP از کش (انقضای ۳۰ دقیقه‌ای)
        $previousType = \Illuminate\Support\Facades\Cache::get($cacheKey);

        if ($previousType === $newType) {
            // کاربر دقیقاً همان رای ثبت شده قبلی را مجدداً زده — نیازی به تغییر نیست
            $reactions = [
                'thoughtful' => $content->reactions()->where('type', 'thoughtful')->count(),
                'inspiring' => $content->reactions()->where('type', 'inspiring')->count(),
                'informative' => $content->reactions()->where('type', 'informative')->count(),
            ];

            return response()->json([
                'message' => 'رای شما قبلاً ثبت شده است.',
                'reactions' => $reactions,
            ]);
        }

        // اگر این IP قبلاً رای دیگری در ۳۰ دقیقه اخیر داده، رای قبلی را پاک کن
        if ($previousType) {
            \App\Models\ArticleReaction::where('content_id', $content->id)
                ->where('ip_address', $ip)
                ->delete();
        }

        // رای جدید را در دیتابیس update/create کن و IP را برای ۳۰ دقیقه در کش ذخیره کن
        \App\Models\ArticleReaction::updateOrCreate(
            [
                'content_id' => $content->id,
                'ip_address' => $ip,
            ],
            [
                'type' => $newType,
            ]
        );

        // ثبت IP در کش لاراول برای ۳۰ دقیقه (۱۸۰۰ ثانیه)
        \Illuminate\Support\Facades\Cache::put($cacheKey, $newType, 1800);

        $reactions = [
            'thoughtful' => $content->reactions()->where('type', 'thoughtful')->count(),
            'inspiring' => $content->reactions()->where('type', 'inspiring')->count(),
            'informative' => $content->reactions()->where('type', 'informative')->count(),
        ];

        return response()->json([
            'message' => 'واکنش شما با موفقیت ثبت شد.',
            'reactions' => $reactions,
        ]);
    }

    /**
     * آمار بازدید کلی
     */
    public function analytics(Request $request)
    {
        $totalViews = PageView::count();
        $totalContents = Content::published()->count();
        $todayViews = PageView::whereDate('created_at', today())->count();
        $weekViews = PageView::whereDate('created_at', '>=', now()->subDays(7))->count();

        $topContents = Content::published()
            ->orderBy('views_count', 'desc')
            ->limit(10)
            ->get(['id', 'title', 'slug', 'views_count']);

        $dailyViews = PageView::selectRaw('DATE(created_at) as date, COUNT(*) as count')
            ->whereDate('created_at', '>=', now()->subDays(30))
            ->groupBy('date')
            ->orderBy('date')
            ->get();

        return response()->json([
            'total_views' => $totalViews,
            'total_contents' => $totalContents,
            'today_views' => $todayViews,
            'week_views' => $weekViews,
            'top_contents' => $topContents,
            'daily_views' => $dailyViews,
        ]);
    }

    /**
     * نمایش یک دسته‌بندی با slug برای سایت عمومی
     */
    public function categoryBySlug(string $slug)
    {
        $category = \App\Models\Category::where('slug', $slug)
            ->where('is_active', true)
            ->first();

        if (!$category) {
            return response()->json([
                'message' => 'دسته‌بندی یافت نشد.',
            ], 404);
        }

        return new \App\Http\Resources\CategoryResource($category);
    }

    /**
     * نمایش یک کلیدواژه با slug برای سایت عمومی
     */
    public function tagBySlug(string $slug)
    {
        $tag = \App\Models\Tag::withCount('contents')->where('slug', $slug)->first();

        if (!$tag) {
            return response()->json([
                'message' => 'کلیدواژه یافت نشد.',
            ], 404);
        }

        return new \App\Http\Resources\TagResource($tag);
    }

    /**
     * لیست همه دسته‌بندی‌های فعال با تعداد محتوای منتشر شده
     */
    public function allCategories(): JsonResponse
    {
        $categories = \App\Models\Category::where('is_active', true)
            ->whereNull('parent_id')
            ->withCount(['contents' => function ($q) {
                $q->where('status', 'منتشر شده')->whereNotNull('published_at');
            }])
            ->with(['children' => function ($q) {
                $q->where('is_active', true)
                  ->withCount(['contents' => function ($q2) {
                      $q2->where('status', 'منتشر شده')->whereNotNull('published_at');
                  }]);
            }])
            ->orderBy('name')
            ->get();

        return response()->json(['data' => $categories]);
    }

    /**
     * تنظیمات سایت برای سایت عمومی
     */
    public function settings(): SiteSettingResource
    {
        return new SiteSettingResource(SiteSetting::getSettings());
    }

    /**
     * منوهای سایت برای سایت عمومی
     */
    public function menus(Request $request)
    {
        $query = MenuItem::where('is_active', true)
            ->whereNull('parent_id')
            ->with('children');

        if ($location = $request->get('location', 'main')) {
            $query->where('location', $location);
        }

        return MenuItemResource::collection(
            $query->orderBy('sort_order')->get()
        );
    }

    /**
     * پیش‌نمایش محتوا — فقط برای کاربران احراز هویت‌شده (ادمین)
     * نمایش محتوا بر اساس slug فارغ از وضعیت
     */
    public function preview(string $slug)
    {
        $content = Content::with(['author', 'category', 'tags', 'attachments'])
            ->where('slug', $slug)
            ->first();

        if (!$content) {
            return response()->json([
                'message' => 'محتوا یافت نشد.',
            ], 404);
        }

        return new ContentResource($content);
    }

    /**
     * Get short link URL for a content ID
     */
    public function shortLink(int $id)
    {
        $content = Content::published()
            ->where('id', $id)
            ->whereNotNull('published_at')
            ->where('type', '!=', 'صفحه')
            ->first();

        if (!$content) {
            return response()->json([
                'message' => 'محتوا یافت نشد.',
            ], 404);
        }

        $siteUrl = config('app.url');
        
        return response()->json([
            'short_link' => "{$siteUrl}/p/{$id}",
            'full_link' => "{$siteUrl}/articles/{$content->slug}",
        ]);
    }

    /**
     * Get today's daily pick (پیشنهاد روز)
     */
    public function dailyPick(): JsonResponse
    {
        $dailyPick = DailyPick::getDailyPick();

        if (!$dailyPick || !$dailyPick->content) {
            return response()->json([
                'data' => null,
            ]);
        }

        return response()->json([
            'data' => new ContentResource($dailyPick->content),
        ]);
    }
}
