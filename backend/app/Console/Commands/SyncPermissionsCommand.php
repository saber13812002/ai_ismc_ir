<?php

namespace App\Console\Commands;

use App\Support\AccessControl;
use Illuminate\Console\Command;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class SyncPermissionsCommand extends Command
{
    protected $signature = 'permissions:sync
                            {--prune : دسترسی‌هایی که در کاتالوگ نیستند حذف شوند}';

    protected $description = 'همگام‌سازی نقش‌ها و دسترسی‌ها با کاتالوگ برنامه';

    public function handle(PermissionRegistrar $registrar): int
    {
        $registrar->forgetCachedPermissions();
        $guard = (string) config('auth.defaults.guard', 'web');

        foreach (AccessControl::roles() as $roleName) {
            Role::findOrCreate($roleName, $guard);
        }

        $catalog = AccessControl::permissions();
        $byRole = [];

        // 1. ابتدا تمام Permissionها را ایجاد می‌کنیم
        foreach ($catalog as $permissionName => $roleNames) {
            Permission::findOrCreate($permissionName, $guard);
            foreach ($roleNames as $roleName) {
                $byRole[$roleName][] = $permissionName;
            }
        }

        // 2. سپس دسترسی‌ها را به نقش‌ها متصل می‌کنیم
        foreach (AccessControl::roles() as $roleName) {
            $role = Role::findByName($roleName, $guard);
            $permissions = Permission::whereIn('name', $byRole[$roleName] ?? [])
                ->where('guard_name', $guard)
                ->get();
            $role->syncPermissions($permissions);
        }

        if ($this->option('prune')) {
            Permission::query()
                ->where('guard_name', $guard)
                ->whereNotIn('name', array_keys($catalog))
                ->each(function (Permission $permission): void {
                    $this->warn("حذف دسترسی اضافی: {$permission->name}");
                    $permission->delete();
                });
        }

        $registrar->forgetCachedPermissions();

        $this->info('نقش‌ها و دسترسی‌ها همگام شدند.');
        $this->table(
            ['نقش', 'تعداد دسترسی'],
            collect(AccessControl::roles())->map(fn (string $name) => [
                $name,
                (string) count($byRole[$name] ?? []),
            ])->all(),
        );

        return self::SUCCESS;
    }
}
