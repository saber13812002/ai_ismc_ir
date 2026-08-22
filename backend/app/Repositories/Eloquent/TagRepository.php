<?php

namespace App\Repositories\Eloquent;

use App\Models\Tag;
use App\Repositories\Contracts\TagRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use App\Helpers\PersianSlug;
use Illuminate\Database\Eloquent\Builder;

class TagRepository extends BaseRepository implements TagRepositoryInterface
{
    public function __construct(Tag $model)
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

        $perPage = min((int) ($filters['per_page'] ?? 15), 100);

        return $query->paginate($perPage);
    }

    public function findWithCount(int $id): ?Tag
    {
        return $this->model->withCount('contents')->find($id);
    }

    public function create(array $data): Tag
    {
        if (empty($data['slug'])) {
            $data['slug'] = PersianSlug::unique($data['name']);
        }

        return $this->model->create($data);
    }
}
