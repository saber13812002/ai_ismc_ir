<?php

namespace Database\Seeders;

use App\Models\User;
use App\Support\AccessControl;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Artisan;

class RoleAndAdminSeeder extends Seeder
{
    public function run(): void
    {
        Artisan::call('permissions:sync');

        if (app()->environment('production')) {
            return;
        }

        $this->ensureUser('admin@cms.local', 'مدیر سیستم', '۰۹۰۰۰۰۰۰۰۰۰', AccessControl::ROLE_ADMIN);
        $this->ensureUser('editor@cms.local', 'ویراستار', '۰۹۱۱۱۱۱۱۱۱۱', AccessControl::ROLE_EDITOR);
        $this->ensureUser('author@cms.local', 'نویسنده', '۰۹۲۲۲۲۲۲۲۲۲', AccessControl::ROLE_AUTHOR);
    }

    private function ensureUser(string $email, string $name, string $phone, string $role): void
    {
        $user = User::query()->firstOrCreate(
            ['email' => $email],
            [
                'name' => $name,
                'password' => 'password',
                'phone' => $phone,
                'status' => 'فعال',
            ],
        );

        $user->syncRoles([$role]);
    }
}
