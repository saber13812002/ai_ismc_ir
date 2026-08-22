<?php

namespace App\Services;

use App\Exceptions\NotFoundException;
use App\Repositories\Contracts\UserRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class UserService
{
    public function __construct(
        private UserRepositoryInterface $userRepository
    ) {}

    public function getPaginated(array $filters): LengthAwarePaginator
    {
        return $this->userRepository->paginateWithFilters($filters);
    }

    public function find(int $id)
    {
        $user = $this->userRepository->findWithRoles($id);

        if (!$user) {
            throw new NotFoundException('کاربر یافت نشد.');
        }

        return $user;
    }

    public function create(array $data, array $roles = [])
    {
        return $this->userRepository->createWithRoles($data, $roles);
    }

    public function update(int $id, array $data, ?array $roles = null)
    {
        $user = $this->userRepository->find($id);

        if (!$user) {
            throw new NotFoundException('کاربر یافت نشد.');
        }

        return $this->userRepository->updateWithRoles($id, $data, $roles);
    }

    public function delete(int $id): void
    {
        $user = $this->userRepository->find($id);

        if (!$user) {
            throw new NotFoundException('کاربر یافت نشد.');
        }

        $this->userRepository->delete($id);
    }
}
