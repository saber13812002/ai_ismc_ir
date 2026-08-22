<?php

namespace Database\Seeders;

use App\Helpers\PersianSlug;
use App\Models\Category;
use App\Models\Content;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Database\Seeder;

class ContentSeeder extends Seeder
{
    public function run(): void
    {
        // دسته‌بندی‌ها
        $tech = Category::create([
            'name' => 'فناوری',
            'slug' => PersianSlug::make('فناوری'),
            'description' => 'اخبار و مقالات فناوری',
            'is_active' => true,
        ]);

        $web = Category::create([
            'name' => 'وب',
            'slug' => PersianSlug::make('وب'),
            'parent_id' => $tech->id,
            'is_active' => true,
        ]);

        $mobile = Category::create([
            'name' => 'موبایل',
            'slug' => PersianSlug::make('موبایل'),
            'parent_id' => $tech->id,
            'is_active' => true,
        ]);

        $culture = Category::create([
            'name' => 'فرهنگ و هنر',
            'slug' => PersianSlug::make('فرهنگ و هنر'),
            'is_active' => true,
        ]);

        // کلیدواژه‌ها
        $tags = collect(['لاراول', 'نکست‌جی‌اس', 'ری‌اکت', 'پی‌اچ‌پی', 'جاوااسکریپت', 'برنامه‌نویسی'])
            ->map(fn($name) => Tag::create([
                'name' => $name,
                'slug' => PersianSlug::make($name),
            ]));

        // محتواها
        $author = User::where('email', 'author@cms.local')->first();
        $editor = User::where('email', 'editor@cms.local')->first();

        $contents = [
            [
                'title' => 'آموزش لاراول برای مبتدیان',
                'body' => '<p>لاراول یکی از محبوب‌ترین فریم‌ورک‌های پی‌اچ‌پی است. در این مقاله به بررسی اصول اولیه آن می‌پردازیم.</p>',
                'status' => 'منتشر شده',
                'type' => 'مقاله',
                'category_id' => $web->id,
                'author_id' => $author->id,
                'published_at' => now()->subDays(5),
            ],
            [
                'title' => 'معرفی نکست‌جی‌اس ۱۵',
                'body' => '<p>نکست‌جی‌اس نسخه ۱۵ با امکانات جدیدی عرضه شده است. در این مقاله آن‌ها را بررسی می‌کنیم.</p>',
                'status' => 'منتشر شده',
                'type' => 'خبر',
                'category_id' => $web->id,
                'author_id' => $editor->id,
                'published_at' => now()->subDays(2),
            ],
            [
                'title' => 'بهترین روش‌های طراحی رست ای‌پی‌آی',
                'body' => '<p>طراحی ای‌پی‌آی‌های رست نیازمند رعایت اصولی است که در این مقاله به آن‌ها می‌پردازیم.</p>',
                'status' => 'در انتظار بررسی',
                'type' => 'مقاله',
                'category_id' => $tech->id,
                'author_id' => $author->id,
            ],
            [
                'title' => 'بررسی جدیدترین گوشی‌های هوشمند',
                'body' => '<p>در این مقاله جدیدترین گوشی‌های هوشمند بازار را بررسی می‌کنیم.</p>',
                'status' => 'پیش‌نویس',
                'type' => 'مقاله',
                'category_id' => $mobile->id,
                'author_id' => $author->id,
            ],
            [
                'title' => 'هنر دیجیتال و آینده آن',
                'body' => '<p>هنر دیجیتال در سال‌های اخیر رشد چشمگیری داشته است.</p>',
                'status' => 'رد شده',
                'type' => 'مقاله',
                'category_id' => $culture->id,
                'author_id' => $author->id,
                'rejection_reason' => 'محتوا نیاز به توسعه بیشتری دارد.',
            ],
        ];

        foreach ($contents as $contentData) {
            $content = Content::create(array_merge($contentData, [
                'slug' => PersianSlug::unique($contentData['title']),
            ]));

            $content->tags()->sync($tags->random(2)->pluck('id')->toArray());
        }
    }
}
