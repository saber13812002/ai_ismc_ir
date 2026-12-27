<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Content\RejectContentRequest;
use App\Http\Requests\Content\StoreContentRequest;
use App\Http\Requests\Content\UpdateContentRequest;
use App\Http\Resources\ContentResource;
use App\Http\Resources\ContentVersionResource;
use App\Models\Content;
use App\Models\DailyPick;
use App\Services\ContentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ContentController extends Controller
{
    /**
     * فیلدهای تیک «نبض امروز» — مقدار boolean از فرم ادمین
     * به timestamp (true → now) یا null (false) تبدیل می‌شود
     */
    private const PULSE_FIELDS = [
        'short_read_at',
        'deep_read_at',
        'audio_at',
        'featured_at',
    ];

    public function __construct(
        private ContentService $contentService
    ) {}

    public function index(Request $request)
    {
        $contents = $this->contentService->getPaginated(
            $request->only([
                'search', 'status', 'type', 'category_id', 'tag_id',
                'author_id', 'sort_by', 'sort_dir', 'per_page',
            ])
        );

        return ContentResource::collection($contents);
    }

    public function store(StoreContentRequest $request): ContentResource
    {
        $data = $request->only([
            'title', 'slug', 'body', 'excerpt', 'cover_image',
            'status', 'type', 'category_id',
        ]);

        $this->mergePulseFields($data, $request);

        return new ContentResource(
            $this->contentService->create(
                $data,
                $request->user()->id,
                $request->tags ?? []
            )
        );
    }

    public function show(int $content): ContentResource
    {
        return new ContentResource(
            $this->contentService->find($content)
        );
    }

    public function update(UpdateContentRequest $request, int $content): ContentResource
    {
        // Validate mutual exclusivity of short_read_at and deep_read_at
        $this->validatePulseExclusivity($request);

        $data = $request->only([
            'title', 'slug', 'body', 'excerpt', 'cover_image',
            'status', 'type', 'category_id', 'rejection_reason', 'change_note',
        ]);

        $this->mergePulseFields($data, $request);

        return new ContentResource(
            $this->contentService->update(
                $content,
                $data,
                $request->user()->id,
                $request->tags
            )
        );
    }

    /**
     * Validate that short_read_at and deep_read_at are not both set to true
     */
    private function validatePulseExclusivity(Request $request): void
    {
        $shortRead = $request->boolean('short_read_at');
        $deepRead = $request->boolean('deep_read_at');

        if ($shortRead && $deepRead) {
            abort(response()->json([
                'message' => 'کوتاه‌خوان و روایت عمیق نمی‌توانند همزمان فعال باشند',
            ], 422));
        }
    }

    /**
     * تبدیل تیک‌های نبض امروز به timestamp
     * true → now() (زمان آخرین انتخاب توسط ادمین)
     * false → null (برداشتن تیک)
     *
     * فقط در صورتی اعمال می‌شود که کلید در درخواست وجود داشته باشد؛
     * این‌طوری کلاینت‌های قدیمی که این فیلدها را نمی‌فرستند،
     * بدون قصد timestamp‌ها را خالی نمی‌کنند.
     */
    private function mergePulseFields(array &$data, Request $request): void
    {
        foreach (self::PULSE_FIELDS as $field) {
            if ($request->has($field)) {
                $data[$field] = $request->boolean($field) ? now() : null;
            }
        }
    }

    public function destroy(int $content): JsonResponse
    {
        $this->contentService->delete($content);

        return response()->json([
            'message' => 'محتوا با موفقیت به سطل بازیافت منتقل شد.',
        ]);
    }

    /**
     * بازیابی محتوا از سطل بازیافت
     */
    public function restore(int $content): ContentResource
    {
        return new ContentResource(
            $this->contentService->restore($content)
        );
    }

    /**
     * حذف دائمی محتوا
     */
    public function forceDelete(int $content): JsonResponse
    {
        $this->contentService->forceDelete($content);

        return response()->json([
            'message' => 'محتوا برای همیشه حذف شد.',
        ]);
    }

    /**
     * فهرست محتوای حذف‌شده (سطل بازیافت)
     */
    public function trashed(Request $request)
    {
        $perPage = min((int) $request->get('per_page', 15), 100);
        $contents = $this->contentService->getTrashed($perPage);

        return ContentResource::collection($contents);
    }

    public function submitForReview(int $content): ContentResource
    {
        return new ContentResource(
            $this->contentService->submitForReview($content)
        );
    }

    public function publish(int $content): ContentResource
    {
        return new ContentResource(
            $this->contentService->publish($content)
        );
    }

    /**
     * لغو انتشار — بازگرداندن به پیش‌نویس
     */
    public function unpublish(int $content): ContentResource
    {
        return new ContentResource(
            $this->contentService->unpublish($content)
        );
    }

    public function reject(RejectContentRequest $request, int $content): ContentResource
    {
        return new ContentResource(
            $this->contentService->reject(
                $content,
                $request->rejection_reason
            )
        );
    }

    public function versions(int $content)
    {
        $versions = $this->contentService->getVersions($content);

        return ContentVersionResource::collection($versions);
    }

    /**
     * Suggest an English slug from a Persian title
     */
    public function suggestSlug(Request $request)
    {
        $request->validate([
            'title' => 'required|string|max:255',
        ]);

        $slug = $this->contentService->suggestSlug($request->input('title'));

        return response()->json([
            'slug' => $slug,
        ]);
    }

    /**
     * Set this content as the daily pick
     */
    public function setDailyPick(Content $content): JsonResponse
    {
        DailyPick::setDailyPick($content->id);

        return response()->json([
            'message' => 'محتوا به عنوان پیشنهاد روز انتخاب شد.',
        ]);
    }
}
