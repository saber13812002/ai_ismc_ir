<?php

namespace App\Repositories\Eloquent;

use App\Models\Category;
use App\Repositories\Contracts\CategoryRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use App\Helpers\PersianSlug;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;

class CategoryRepository extends BaseRepository implements CategoryRepositoryInterface
{
    public function __construct(Category $model)
    {
        parent::__construct($model);
    }

    public function paginateWithFilters(array $filters): LengthAwarePaginator
    {
        $query = $this->model->withCount('contents');

        if (!empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function (Builder $q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('slug', 'like', "%{$search}%");
            });
        }

        if (!empty($filters['is_active'])) {
            $query->where('is_active', true);
        }

        if (array_key_exists('parent_id', $filters)) {
            $parentId = $filters['parent_id'];
            $query->where('parent_id', $parentId === 'null' ? null : $parentId);
        }

        $perPage = min((int) ($filters['per_page'] ?? 15), 100);

        return $query->paginate($perPage);
    }

    public function getTree(): Collection
    {
        return $this->model->whereNull('parent_id')
            ->with('children')
            ->withCount('contents')
            ->get();
    }

    public function findWithRelations(int $id): ?Category
    {
        return $this->model->with(['parent', 'children'])->find($id);
    }

    public function findByParent(?int $parentId): Collection
    {
        return $this->model->where('parent_id', $parentId)->get();
    }

    public function create(array $data): Category
    {
        if (empty($data['slug'])) {
            $data['slug'] = PersianSlug::unique($data['name']);
        }

        return $this->model->create($data);
    }
}
