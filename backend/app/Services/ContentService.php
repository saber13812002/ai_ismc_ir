<?php

namespace App\Services;

use App\Exceptions\NotFoundException;
use App\Helpers\SlugTransliterator;
use App\Models\Content;
use App\Repositories\Contracts\ContentRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class ContentService
{
    public function __construct(
        private ContentRepositoryInterface $contentRepository,
        private UploadService $uploadService,
        private SitemapService $sitemapService
    ) {}

    public function getPaginated(array $filters): LengthAwarePaginator
    {
        return $this->contentRepository->paginateWithFilters($filters);
    }

    public function find(int $id)
    {
        $content = $this->contentRepository->findWithRelations($id);

        if (!$content) {
            throw new NotFoundException('محتوا یافت نشد.');
        }

        return $content;
    }

    public function create(array $data, int $authorId, array $tagIds = [])
    {
        $data['author_id'] = $authorId;

        // Auto-generate English slug if slug is empty or contains Persian characters
        if (empty($data['slug']) || $this->containsPersianChars($data['slug'])) {
            $data['slug'] = SlugTransliterator::generateFromTitle($data['title']);
        }

        // Slug conflict resolution
        $slugNotice = $this->resolveSlugConflict($data, null);

        $content = $this->contentRepository->createWithTags($data, $tagIds);

        // ذخیره نسخه اول
        $this->contentRepository->createVersion(
            $content,
            $authorId,
            $content->title,
            $content->body,
            'ایجاد محتوا'
        );

        // اگر محتوا منتشر شده، sitemap را آپدیت کن
        if ($content->status === 'منتشر شده') {
            $this->sitemapService->notify('content_created');
        }

        if ($slugNotice) {
            $content->setAttribute('_slug_notice', $slugNotice);
        }

        return $content;
    }

    public function update(int $id, array $data, int $editorId, ?array $tagIds = null)
    {
        $content = $this->contentRepository->find($id);

        if (!$content) {
            throw new NotFoundException('محتوا یافت نشد.');
        }

        // Auto-generate English slug if slug is empty or contains Persian characters
        if (isset($data['slug']) && (empty($data['slug']) || $this->containsPersianChars($data['slug']))) {
            $data['slug'] = SlugTransliterator::generateFromTitle($data['title']);
        }

        // Slug conflict resolution on update
        if (isset($data['slug']) && $data['slug'] !== $content->slug) {
            $slugNotice = $this->resolveSlugConflict($data, $id);
        }

        // حذف تصویر قبلی اگر کاور تغییر کرده یا حذف شده باشد
        if (array_key_exists('cover_image', $data)) {
            $oldCover = $content->cover_image;
            $newCover = $data['cover_image'];

            if ($oldCover !== $newCover && $this->uploadService->isStoredUrl((string) $oldCover)) {
                $this->uploadService->deleteByUrl($oldCover);
            }
        }

        $data['_editor_id'] = $editorId;

        $result = $this->contentRepository->updateWithTags($id, $data, $tagIds);

        // اگر محتوای منتشرشده ویرایش شد، sitemap را آپدیت کن
        if ($result->status === 'منتشر شده') {
            $this->sitemapService->notify('content_updated');
        }

        if (isset($slugNotice)) {
            $result->setAttribute('_slug_notice', $slugNotice);
        }

        return $result;
    }

    /**
     * Soft delete — انتقال به سطل بازیافت
     */
    public function delete(int $id): void
    {
        $content = $this->contentRepository->find($id);

        if (!$content) {
            throw new NotFoundException('محتوا یافت نشد.');
        }

        $wasPublished = $content->status === 'منتشر شده';

        // حذف فایل تصویر کاور
        $this->uploadService->deleteByUrl($content->cover_image);

        // Soft delete (instead of hard delete)
        $this->contentRepository->delete($id);

        // اگر محتوای منتشرشده حذف شد، sitemap را آپدیت کن
        if ($wasPublished) {
            $this->sitemapService->notify('content_deleted');
        }
    }

    /**
     * بازیابی محتوا از سطل بازیافت
     */
    public function restore(int $id)
    {
        $content = Content::withTrashed()->findOrFail($id);
        $content->restore();

        return $content->load(['author', 'category', 'tags']);
    }

    /**
     * حذف دائمی محتوا
     */
    public function forceDelete(int $id): void
    {
        $content = Content::withTrashed()->findOrFail($id);

        $wasPublished = $content->status === 'منتشر شده';

        // حذف فایل تصویر کاور
        $this->uploadService->deleteByUrl($content->cover_image);

        $content->forceDelete();

        if ($wasPublished) {
            $this->sitemapService->notify('content_deleted');
        }
    }

    /**
     * فهرست محتوای حذف‌شده (سطل بازیافت)
     */
    public function getTrashed(int $perPage = 15): LengthAwarePaginator
    {
        return Content::onlyTrashed()
            ->with(['author', 'category'])
            ->orderBy('deleted_at', 'desc')
            ->paginate($perPage);
    }

    /**
     * انتشار محتوا — تغییر وضعیت به «منتشر شده» و تنظیم published_at
     */
    public function unpublish(int $id)
    {
        $content = $this->contentRepository->find($id);

        if (!$content) {
            throw new NotFoundException('محتوا یافت نشد.');
        }

        $wasPublished = $content->status === 'منتشر شده';

        $content->update([
            'status' => 'پیش‌نویس',
            'published_at' => null,
        ]);

        if ($wasPublished) {
            $this->sitemapService->notify('content_updated');
        }

        return $content->load(['author', 'category', 'tags']);
    }

    public function submitForReview(int $id)
    {
        $content = $this->contentRepository->find($id);

        if (!$content) {
            throw new NotFoundException('محتوا یافت نشد.');
        }

        return $this->contentRepository->submitForReview($id);
    }

    public function publish(int $id)
    {
        $content = $this->contentRepository->find($id);

        if (!$content) {
            throw new NotFoundException('محتوا یافت نشد.');
        }

        $result = $this->contentRepository->publish($id);

        // انتشار محتوا → sitemap فوری
        $this->sitemapService->notify('content_published');

        return $result;
    }

    public function reject(int $id, string $reason)
    {
        $content = $this->contentRepository->find($id);

        if (!$content) {
            throw new NotFoundException('محتوا یافت نشد.');
        }

        return $this->contentRepository->reject($id, $reason);
    }

    public function getVersions(int $contentId): LengthAwarePaginator
    {
        $content = $this->contentRepository->find($contentId);

        if (!$content) {
            throw new NotFoundException('محتوا یافت نشد.');
        }

        return $this->contentRepository->getVersions($contentId);
    }

    /**
     * تولید نامک یکتا با بررسی تداخل
     * - اگر نامک با محتوای حذف‌شده (trashed) تداخل داشت: نامک تداخلی را تغییر می‌دهد و اصلی را برمی‌گرداند
     * - اگر نامک با محتوای فعال تداخل داشت: پسوند -2، -3، ... اضافه می‌کند
     */
    public function generateUniqueSlug(string $baseSlug, ?int $excludeId = null): string
    {
        $slug = $baseSlug;
        $counter = 1;

        while (true) {
            $existing = Content::withTrashed()->where('slug', $slug);
            if ($excludeId) {
                $existing->where('id', '!=', $excludeId);
            }
            $existingContent = $existing->first();

            if (!$existingContent) {
                return $slug;
            }

            // If conflict is with a trashed content, modify the trashed one's slug
            if ($existingContent->deleted_at !== null) {
                $trashedSlug = $existingContent->slug;
                $suffix = 1;
                do {
                    $trashedSlug = $existingContent->slug . '-' . $suffix;
                    $suffix++;
                } while (Content::withTrashed()->where('slug', $trashedSlug)->exists());

                $existingContent->updateQuietly(['slug' => $trashedSlug]);
                return $slug;
            }

            // If conflict is with an active content, append -2, -3, ...
            $counter++;
            $slug = $baseSlug . '-' . $counter;
        }
    }

    /**
     * بررسی و حل تداخل نامک
     * @return string|null Notice message or null if no conflict
     */
    private function resolveSlugConflict(array &$data, ?int $excludeId = null): ?string
    {
        if (empty($data['slug'])) {
            return null;
        }

        $baseSlug = $data['slug'];
        $existing = Content::withTrashed()->where('slug', $baseSlug);
        if ($excludeId) {
            $existing->where('id', '!=', $excludeId);
        }
        $conflict = $existing->first();

        if (!$conflict) {
            return null;
        }

        // Conflict with trashed content — give the new content the original slug
        if ($conflict->deleted_at !== null) {
            $trashedSlug = $conflict->slug;
            $suffix = 1;
            do {
                $trashedSlug = $conflict->slug . '-' . $suffix;
                $suffix++;
            } while (Content::withTrashed()->where('slug', $trashedSlug)->exists());

            $conflict->updateQuietly(['slug' => $trashedSlug]);

            return "نامک «{$baseSlug}» با یک محتوای حذف‌شده تداخل داشت. نامک محتوای حذف‌شده به «{$trashedSlug}» تغییر یافت.";
        }

        // Conflict with active content — append -2, -3, ...
        $uniqueSlug = $this->generateUniqueSlug($baseSlug, $excludeId);
        $data['slug'] = $uniqueSlug;

        return "نامک «{$baseSlug}» قبلاً استفاده شده بود. نامک به «{$uniqueSlug}» تغییر یافت.";
    }

    /**
     * Suggest an English slug from a Persian title
     */
    public function suggestSlug(string $title): string
    {
        return SlugTransliterator::generateFromTitle($title);
    }

    /**
     * Check if a string contains Persian/Arabic characters
     */
    private function containsPersianChars(string $text): bool
    {
        return preg_match('/[\p{Arabic}]/u', $text) === 1;
    }
}
