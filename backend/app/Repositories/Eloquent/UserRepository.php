<?php

namespace App\Repositories\Eloquent;

use App\Models\User;
use App\Repositories\Contracts\UserRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

class UserRepository extends BaseRepository implements UserRepositoryInterface
{
    public function __construct(User $model)
    {
        parent::__construct($model);
    }

    public function paginateWithFilters(array $filters): LengthAwarePaginator
    {
        $query = $this->model->with('roles');

        if (!empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function (Builder $q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%")
                  ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        if (!empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (!empty($filters['role'])) {
            $query->whereHas('roles', fn(Builder $q) => $q->where('name', $filters['role']));
        }

        $sortBy = $filters['sort_by'] ?? 'created_at';
        $sortDir = ($filters['sort_dir'] ?? 'desc') === 'asc' ? 'asc' : 'desc';

        if (in_array($sortBy, ['name', 'email', 'status', 'created_at'])) {
            $query->orderBy($sortBy, $sortDir);
        }

        $perPage = min((int) ($filters['per_page'] ?? 15), 100);

        return $query->paginate($perPage);
    }

    public function findWithRoles(int $id): ?User
    {
        return $this->model->with('roles')->find($id);
    }

    public function findByEmail(string $email): ?User
    {
        return $this->model->where('email', $email)->first();
    }

    /**
     * یافتن کاربر با شناسه ورود (ایمیل، نام کاربری یا تلفن)
     */
    public function findByIdentifier(string $identifier): ?User
    {
        return $this->model
            ->where('email', $identifier)
            ->orWhere('username', $identifier)
            ->orWhere('phone', $identifier)
            ->first();
    }

    public function createWithRoles(array $data, array $roles = []): User
    {
        $user = $this->model->create($data);

        if (!empty($roles)) {
            $user->assignRole($roles);
        }

        return $user->load('roles');
    }

    public function updateWithRoles(int $id, array $data, ?array $roles = null): User
    {
        $user = $this->find($id);
        $user->update($data);

        if ($roles !== null) {
            $user->syncRoles($roles);
        }

        return $user->load('roles');
    }
}
