<?php

namespace App\Repositories\Contracts;

use App\Models\Tag;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface TagRepositoryInterface extends BaseRepositoryInterface
{
    public function paginateWithFilters(array $filters): LengthAwarePaginator;

    public function findWithCount(int $id): ?Tag;
}
