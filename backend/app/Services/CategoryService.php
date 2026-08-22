<?php

namespace App\Services;

use App\Exceptions\NotFoundException;
use App\Repositories\Contracts\CategoryRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;

class CategoryService
{
    public function __construct(
        private CategoryRepositoryInterface $categoryRepository
    ) {}

    public function getPaginated(array $filters): LengthAwarePaginator
    {
        return $this->categoryRepository->paginateWithFilters($filters);
    }

    public function getTree(): Collection
    {
        return $this->categoryRepository->getTree();
    }

    public function find(int $id)
    {
        $category = $this->categoryRepository->findWithRelations($id);

        if (!$category) {
            throw new NotFoundException('دسته‌بندی یافت نشد.');
        }

        return $category;
    }

    public function create(array $data)
    {
        return $this->categoryRepository->create($data);
    }

    public function update(int $id, array $data)
    {
        $category = $this->categoryRepository->find($id);

        if (!$category) {
            throw new NotFoundException('دسته‌بندی یافت نشد.');
        }

        return $this->categoryRepository->update($id, $data);
    }

    public function delete(int $id): void
    {
        $category = $this->categoryRepository->find($id);

        if (!$category) {
            throw new NotFoundException('دسته‌بندی یافت نشد.');
        }

        $this->categoryRepository->delete($id);
    }
}
