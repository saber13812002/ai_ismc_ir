<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Role;

class RoleAndAdminSeeder extends Seeder
{
    public function run(): void
    {
        // ایجاد نقش‌ها به فارسی
        $adminRole = Role::create(['name' => 'مدیر']);
        $editorRole = Role::create(['name' => 'ویراستار']);
        $authorRole = Role::create(['name' => 'نویسنده']);

        // ایجاد کاربر مدیر
        $admin = User::create([
            'name' => 'مدیر سیستم',
            'email' => 'admin@cms.local',
            'password' => 'password',
            'phone' => '۰۹۰۰۰۰۰۰۰۰۰',
            'status' => 'فعال',
        ]);

        $admin->assignRole($adminRole);

        // ایجاد کاربر ویراستار
        $editor = User::create([
            'name' => 'ویراستار',
            'email' => 'editor@cms.local',
            'password' => 'password',
            'phone' => '۰۹۱۱۱۱۱۱۱۱۱',
            'status' => 'فعال',
        ]);

        $editor->assignRole($editorRole);

        // ایجاد کاربر نویسنده
        $author = User::create([
            'name' => 'نویسنده',
            'email' => 'author@cms.local',
            'password' => 'password',
            'phone' => '۰۹۲۲۲۲۲۲۲۲۲',
            'status' => 'فعال',
        ]);

        $author->assignRole($authorRole);
    }
}
