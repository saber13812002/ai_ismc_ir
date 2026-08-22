<?php

namespace App\Services;

use App\Exceptions\NotFoundException;
use App\Repositories\Contracts\TagRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class TagService
{
    public function __construct(
        private TagRepositoryInterface $tagRepository
    ) {}

    public function getPaginated(array $filters): LengthAwarePaginator
    {
        return $this->tagRepository->paginateWithFilters($filters);
    }

    public function find(int $id)
    {
        $tag = $this->tagRepository->findWithCount($id);

        if (!$tag) {
            throw new NotFoundException('کلیدواژه یافت نشد.');
        }

        return $tag;
    }

    public function create(array $data)
    {
        return $this->tagRepository->create($data);
    }

    public function update(int $id, array $data)
    {
        $tag = $this->tagRepository->find($id);

        if (!$tag) {
            throw new NotFoundException('کلیدواژه یافت نشد.');
        }

        return $this->tagRepository->update($id, $data);
    }

    public function delete(int $id): void
    {
        $tag = $this->tagRepository->find($id);

        if (!$tag) {
            throw new NotFoundException('کلیدواژه یافت نشد.');
        }

        $this->tagRepository->delete($id);
    }
}
