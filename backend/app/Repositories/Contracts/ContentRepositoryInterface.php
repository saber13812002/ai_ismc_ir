<?php

namespace App\Repositories\Contracts;

use App\Models\Content;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface ContentRepositoryInterface extends BaseRepositoryInterface
{
    public function paginateWithFilters(array $filters): LengthAwarePaginator;

    public function findWithRelations(int $id): ?Content;

    public function createWithTags(array $data, array $tagIds = []): Content;

    public function updateWithTags(int $id, array $data, ?array $tagIds = null): Content;

    public function createVersion(Content $content, int $editorId, string $title, string $body, string $note): void;

    public function submitForReview(int $id): Content;

    public function publish(int $id): Content;

    public function reject(int $id, string $reason): Content;

    public function getVersions(int $contentId): LengthAwarePaginator;
}
