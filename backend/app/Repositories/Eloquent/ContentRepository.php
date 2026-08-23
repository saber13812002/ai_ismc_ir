<?php

namespace App\Repositories\Eloquent;

use App\Helpers\PersianSlug;
use App\Models\Content;
use App\Repositories\Contracts\ContentRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

class ContentRepository extends BaseRepository implements ContentRepositoryInterface
{
    public function __construct(Content $model)
    {
        parent::__construct($model);
    }

    public function paginateWithFilters(array $filters): LengthAwarePaginator
    {
        $query = $this->model->with(['author', 'category', 'tags', 'attachments']);

        if (!empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function (Builder $q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('excerpt', 'like', "%{$search}%");
            });
        }

        if (!empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (!empty($filters['type'])) {
            $query->where('type', $filters['type']);
        }

        if (!empty($filters['category_id'])) {
            $query->where('category_id', $filters['category_id']);
        }

        if (!empty($filters['tag_id'])) {
            $query->whereHas('tags', fn(Builder $q) => $q->where('tags.id', $filters['tag_id']));
        }

        if (!empty($filters['author_id'])) {
            $query->where('author_id', $filters['author_id']);
        }

        $sortBy = $filters['sort_by'] ?? 'created_at';
        $sortDir = ($filters['sort_dir'] ?? 'desc') === 'asc' ? 'asc' : 'desc';

        if (in_array($sortBy, ['title', 'created_at', 'updated_at', 'published_at', 'status'])) {
            $query->orderBy($sortBy, $sortDir);
        }

        $perPage = min((int) ($filters['per_page'] ?? 15), 100);

        return $query->paginate($perPage);
    }

    public function findWithRelations(int $id): ?Content
    {
        return $this->model->with(['author', 'category', 'tags', 'attachments'])->find($id);
    }

    public function createWithTags(array $data, array $tagIds = []): Content
    {
        if (empty($data['slug'])) {
            $data['slug'] = PersianSlug::unique($data['title']);
        }

        // اطمینان از مقادیر پیش‌فرض فارسی
        if (empty($data['status'])) {
            $data['status'] = 'پیش‌نویس';
        }
        if (empty($data['type'])) {
            $data['type'] = 'مقاله';
        }

        $content = $this->model->create($data);

        if (!empty($tagIds)) {
            $content->tags()->sync($tagIds);
        }

        return $content->load(['author', 'category', 'tags']);
    }

    public function updateWithTags(int $id, array $data, ?array $tagIds = null): Content
    {
        $content = $this->find($id);

        $oldTitle = $content->title;
        $oldBody = $content->body;

        $content->update($data);

        if ($tagIds !== null) {
            $content->tags()->sync($tagIds);
        }

        // ذخیره نسخه جدید اگر عنوان یا متن تغییر کرد
        if ($oldTitle !== $content->title || $oldBody !== $content->body) {
            $this->createVersion(
                $content,
                $data['_editor_id'] ?? 0,
                $content->title,
                $content->body,
                $data['change_note'] ?? 'ویرایش محتوا'
            );
        }

        return $content->load(['author', 'category', 'tags']);
    }

    public function createVersion(Content $content, int $editorId, string $title, string $body, string $note): void
    {
        $lastVersion = $content->versions()->max('version_number') ?? 0;

        $content->versions()->create([
            'editor_id' => $editorId,
            'version_number' => $lastVersion + 1,
            'title' => $title,
            'body' => $body,
            'change_note' => $note,
        ]);
    }

    public function submitForReview(int $id): Content
    {
        $content = $this->find($id);
        $content->update(['status' => 'در انتظار بررسی']);

        return $content->load(['author', 'category', 'tags']);
    }

    public function publish(int $id): Content
    {
        $content = $this->find($id);
        $content->update([
            'status' => 'منتشر شده',
            'published_at' => now(),
            'rejection_reason' => null,
        ]);

        return $content->load(['author', 'category', 'tags']);
    }

    public function reject(int $id, string $reason): Content
    {
        $content = $this->find($id);
        $content->update([
            'status' => 'رد شده',
            'rejection_reason' => $reason,
        ]);

        return $content->load(['author', 'category', 'tags']);
    }

    public function getVersions(int $contentId): LengthAwarePaginator
    {
        $content = $this->find($contentId);

        return $content->versions()
            ->with('editor')
            ->orderBy('version_number', 'desc')
            ->paginate(15);
    }
}
