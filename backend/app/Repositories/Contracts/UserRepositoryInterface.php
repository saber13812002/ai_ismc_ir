<?php

namespace App\Repositories\Contracts;

use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface UserRepositoryInterface extends BaseRepositoryInterface
{
    public function paginateWithFilters(array $filters): LengthAwarePaginator;

    public function findWithRoles(int $id): ?User;

    public function findByEmail(string $email): ?User;

    public function findByIdentifier(string $identifier): ?User;

    public function createWithRoles(array $data, array $roles = []): User;

    public function updateWithRoles(int $id, array $data, ?array $roles = null): User;
}
