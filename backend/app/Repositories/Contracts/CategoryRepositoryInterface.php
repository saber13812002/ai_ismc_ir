<?php

namespace App\Repositories\Contracts;

use App\Models\Category;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;

interface CategoryRepositoryInterface extends BaseRepositoryInterface
{
    public function paginateWithFilters(array $filters): LengthAwarePaginator;

    public function getTree(): Collection;

    public function findWithRelations(int $id): ?Category;

    public function findByParent(?int $parentId): Collection;
}
