<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        $this->call([
            RoleAndAdminSeeder::class,
            SiteSettingSeeder::class,
        ]);

        if (! app()->environment('production')) {
            $this->call(ContentSeeder::class);
        }
    }
}
