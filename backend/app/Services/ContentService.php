<?php

namespace App\Services;

use App\Exceptions\NotFoundException;
use App\Repositories\Contracts\ContentRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class ContentService
{
    public function __construct(
        private ContentRepositoryInterface $contentRepository,
        private UploadService $uploadService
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

        return $this->contentRepository->updateWithTags($id, $data, $tagIds);
    }

    public function delete(int $id): void
    {
        $content = $this->contentRepository->find($id);

        if (!$content) {
            throw new NotFoundException('محتوا یافت نشد.');
        }

        // حذف فایل تصویر کاور
        $this->uploadService->deleteByUrl($content->cover_image);

        $this->contentRepository->delete($id);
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

        return $this->contentRepository->publish($id);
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
