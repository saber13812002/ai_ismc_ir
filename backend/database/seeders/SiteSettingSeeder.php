<?php

namespace Database\Seeders;

use App\Models\MenuItem;
use App\Models\SiteSetting;
use Illuminate\Database\Seeder;

class SiteSettingSeeder extends Seeder
{
    public function run(): void
    {
        // تنظیمات پیش‌فرض سایت — updateOrCreate برای جلوگیری از ساخت ردیف تکراری
        SiteSetting::updateOrCreate(
            ['id' => 1],
            [
                'site_name' => 'سامانه مدیریت محتوا',
                'description' => 'سامانه مدیریت محتوا و مقالات فارسی',
                'footer_text' => '© ۱۴۰۳ سامانه مدیریت محتوا. تمامی حقوق محفوظ است.',
                'primary_color' => '#2563eb',
                'hero_content' => [
                    'title' => 'رسانه مدیریت محتوا و مقالات تحریریه‌ای',
                    'subtitle' => 'ایده‌ها، تجربه‌ها و داستان‌هایی که پیشرفت‌های تازه می‌سازند.',
                    'button_label' => 'مشاهده مقالات',
                    'button_url' => '/articles',
                ],
                'featured_category_ids' => [1, 2, 4],
            ]
        );

        // منوی اصلی
        MenuItem::create([
            'title' => 'صفحه اصلی',
            'url' => '/',
            'type' => 'link',
            'location' => 'main',
            'sort_order' => 0,
            'is_active' => true,
        ]);

        MenuItem::create([
            'title' => 'مقالات',
            'url' => '/articles',
            'type' => 'link',
            'location' => 'main',
            'sort_order' => 1,
            'is_active' => true,
        ]);

        MenuItem::create([
            'title' => 'درباره ما',
            'url' => '/about',
            'type' => 'link',
            'location' => 'main',
            'sort_order' => 2,
            'is_active' => true,
        ]);

        MenuItem::create([
            'title' => 'تماس با ما',
            'url' => '/contact',
            'type' => 'link',
            'location' => 'main',
            'sort_order' => 3,
            'is_active' => true,
        ]);

        // منوی فوتر
        MenuItem::create([
            'title' => 'حریم خصوصی',
            'url' => '/privacy',
            'type' => 'link',
            'location' => 'footer',
            'sort_order' => 0,
            'is_active' => true,
        ]);

        MenuItem::create([
            'title' => 'شرایط استفاده',
            'url' => '/terms',
            'type' => 'link',
            'location' => 'footer',
            'sort_order' => 1,
            'is_active' => true,
        ]);
    }
}
