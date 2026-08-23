<?php

namespace App\Services;

use App\Exceptions\NotFoundException;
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
        if ($content->status === 'published') {
            $this->sitemapService->notify('content_created');
        }

        return $content;
    }

    public function update(int $id, array $data, int $editorId, ?array $tagIds = null)
    {
        $content = $this->contentRepository->find($id);

        if (!$content) {
            throw new NotFoundException('محتوا یافت نشد.');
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
        if ($result->status === 'published') {
            $this->sitemapService->notify('content_updated');
        }

        return $result;
    }

    public function delete(int $id): void
    {
        $content = $this->contentRepository->find($id);

        if (!$content) {
            throw new NotFoundException('محتوا یافت نشد.');
        }

        $wasPublished = $content->status === 'published';

        // حذف فایل تصویر کاور
        $this->uploadService->deleteByUrl($content->cover_image);

        $this->contentRepository->delete($id);

        // اگر محتوای منتشرشده حذف شد، sitemap را آپدیت کن
        if ($wasPublished) {
            $this->sitemapService->notify('content_deleted');
        }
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
}
