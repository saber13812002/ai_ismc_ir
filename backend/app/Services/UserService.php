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

        // جلوگیری از حذف کاربری که نویسنده محتوا یا ویراستار نسخه‌ها است
        if ($user->contents()->exists()) {
            throw new \InvalidArgumentException('امکان حذف این کاربر وجود ندارد زیرا محتوایی به نام او ثبت شده است.');
        }

        if ($user->contentVersions()->exists()) {
            throw new \InvalidArgumentException('امکان حذف این کاربر وجود ندارد زیرا نسخه‌هایی از محتوا توسط او ویرایش شده است.');
        }

        $this->userRepository->delete($id);
    }
}
