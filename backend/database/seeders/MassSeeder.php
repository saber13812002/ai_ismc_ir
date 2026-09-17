<?php

namespace Database\Seeders;

use App\Helpers\PersianSlug;
use App\Models\Category;
use App\Models\Comment;
use App\Models\Content;
use App\Models\ContentAttachment;
use App\Models\ContentVersion;
use App\Models\MenuItem;
use App\Models\PageView;
use App\Models\Tag;
use App\Models\User;
use App\Support\AccessControl;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class MassSeeder extends Seeder
{
    public function run(): void
    {
        $this->command->info('شروع تولید داده‌های انبوه برای تمام مدل‌ها...');

        // 1. Seed Users (At least 60 users)
        $this->seedUsers(60);

        // 2. Seed Categories (At least 55 categories)
        $this->seedCategories(55);

        // 3. Seed Tags (At least 60 tags)
        $this->seedTags(60);

        // 4. Seed Contents (At least 60 contents)
        $this->seedContents(60);

        // 5. Seed Content Versions (At least 60 versions)
        $this->seedContentVersions(60);

        // 6. Seed Content Attachments (At least 60 attachments)
        $this->seedContentAttachments(60);

        // 7. Seed Comments (At least 70 comments)
        $this->seedComments(70);

        // 8. Seed Menu Items (At least 55 menu items)
        $this->seedMenuItems(55);

        // 9. Seed Page Views (At least 100 page views)
        $this->seedPageViews(100);

        $this->command->info('تولید داده‌های انبوه با موفقیت به پایان رسید!');
    }

    private function seedUsers(int $count): void
    {
        $firstNames = ['علی', 'رضا', 'محمد', 'حسین', 'مهدی', 'امیر', 'سار', 'مریم', 'فاطمه', 'زهرا', 'نرگس', 'کامران', 'نیما', 'امین', 'علیرضا', 'احسان', 'سعید', 'میثم', 'یاسمن', 'شیوا', 'ساناز', 'پریسا', 'آرش', 'بابک', 'فرهاد', 'پیمان', 'شایان', 'الهام', 'بهار', 'مونا'];
        $lastNames = ['محمدی', 'حسینی', 'رضایی', 'احمدی', 'کریمی', 'موسوی', 'جعفری', 'قاسمی', 'صادقی', 'ابراهیمی', 'مرادی', 'شریفی', 'فراهانی', 'رحیمی', 'کاظمی', 'صالحی', 'اکبری', 'نجفی', 'پارسایی', 'طاهری', 'بیات', 'خسروی', 'عظیمی', 'یوسفی', 'سلیمانی', 'گودرزی'];
        $statuses = ['فعال', 'فعال', 'فعال', 'فعال', 'غیرفعال', 'مسدود'];
        $roles = [AccessControl::ROLE_AUTHOR, AccessControl::ROLE_EDITOR, AccessControl::ROLE_AUTHOR];

        $currentCount = User::count();
        $target = max(0, $count - $currentCount);

        for ($i = 0; $i < $target; $i++) {
            $firstName = $firstNames[array_rand($firstNames)];
            $lastName = $lastNames[array_rand($lastNames)];
            $name = $firstName . ' ' . $lastName;
            $username = 'user_' . Str::lower(Str::random(6)) . '_' . rand(100, 999);
            $email = $username . '@example.com';
            $phone = '۰۹' . rand(10, 99) . rand(1000000, 9999999);

            $user = User::create([
                'name' => $name,
                'username' => $username,
                'email' => $email,
                'password' => 'password',
                'phone' => $phone,
                'avatar' => rand(0, 1) ? 'https://picsum.photos/seed/user_' . rand(1, 1000) . '/200/200' : null,
                'status' => $statuses[array_rand($statuses)],
                'two_factor_enabled' => (bool) rand(0, 1),
                'last_login_at' => now()->subDays(rand(0, 60))->subHours(rand(0, 23)),
                'last_login_ip' => rand(1, 255) . '.' . rand(0, 255) . '.' . rand(0, 255) . '.' . rand(1, 255),
            ]);

            if (rand(0, 1)) {
                $user->assignRole($roles[array_rand($roles)]);
            }
        }

        $this->command->info('مدل User: تعداد کل رکوردهـا = ' . User::count());
    }

    private function seedCategories(int $count): void
    {
        $categoriesData = [
            'فناوری و دیجتال' => ['وب و برنامه‌نویسی', 'هوش مصنوعی', 'موبایل و تبلت', 'امنیت سایبری', 'شبکه و سرور', 'سخت‌افزار', 'بازی‌های ویدیویی', 'گجت‌های جدید'],
            'علوم و دانش' => ['نجوم و فضا', 'زیست‌شناسی', 'فیزیک و شیمی', 'محیط زیست', 'علوم پزشکی', 'رباتیک'],
            'فرهنگ و هنر' => ['ادبیات و شعر', 'سینما و تئاتر', 'موسیقی اصیل', 'هنرهای تجسمی', 'معماری و طراحی', 'عکاسی'],
            'سبک زندگی' => ['سلامت و تغذیه', 'ورزش و تناسب اندام', 'گردشگری و سفر', 'مد و پوشاک', 'دکوراسیون داخلی', 'روانشناسی و رشد فردی'],
            'کسب و کار و اقتصاد' => ['استارتاپ و کارآفرینی', 'دیجیتال مارکتینگ', 'بورس و سرمایه‌گذاری', 'ارزهای دیجیتال', 'مدیریت و رهبری', 'تجارت الکترونیک'],
            'اخبار و رویدادها' => ['اخبار داخلی', 'اخبار بین‌الملل', 'گزارش ویژه', 'مصاحبه و گفتگو', 'تحلیل و نقد'],
            'آموزش و یادگیری' => ['آموزش زبان', 'مهارت‌های نرم', 'فناوری اطلاعات', 'طراحی گرافیک', 'بازاریابی'],
        ];

        $currentCount = Category::count();
        if ($currentCount >= $count) {
            $this->command->info('مدل Category: تعداد کل رکوردهـا = ' . $currentCount);
            return;
        }

        $parentIds = [];

        foreach ($categoriesData as $parentName => $subCats) {
            $parent = Category::firstOrCreate(
                ['name' => $parentName],
                [
                    'slug' => PersianSlug::unique($parentName),
                    'description' => 'مجموعه مقالات و مطالب مربوط به ' . $parentName,
                    'image' => 'https://picsum.photos/seed/cat_' . md5($parentName) . '/800/600',
                    'is_active' => true,
                ]
            );
            $parentIds[] = $parent->id;

            foreach ($subCats as $subName) {
                $sub = Category::firstOrCreate(
                    ['name' => $subName],
                    [
                        'slug' => PersianSlug::unique($subName),
                        'parent_id' => $parent->id,
                        'description' => 'آخرین اخبار و بررسی‌های ' . $subName,
                        'image' => 'https://picsum.photos/seed/cat_' . md5($subName) . '/800/600',
                        'is_active' => (bool) (rand(1, 10) > 1),
                    ]
                );
            }
        }

        // Add additional unique categories if total count is still less than $count
        $extraTopics = ['خودرو و حمل و نقل', 'انرژی‌های پاک', 'فناوری مالی (فین‌تک)', 'بازی‌سازی', 'داده‌کاوی', 'پردازش ابری', 'اینترنت اشیاء', 'بلاک‌چین', 'واقعیت مجازی', 'صنایع دستی', 'کتابخوانی', ' آشپزی و شیرینی‌پزی', 'نگهداری از پت', 'یوگا و مدیتیشن', 'تولید محتوا'];

        foreach ($extraTopics as $topic) {
            if (Category::count() >= $count) break;
            Category::firstOrCreate(
                ['name' => $topic],
                [
                    'slug' => PersianSlug::unique($topic),
                    'parent_id' => !empty($parentIds) && rand(0, 1) ? $parentIds[array_rand($parentIds)] : null,
                    'description' => 'مباحث مرتبط با ' . $topic,
                    'image' => 'https://picsum.photos/seed/cat_' . md5($topic) . '/800/600',
                    'is_active' => true,
                ]
            );
        }

        $this->command->info('مدل Category: تعداد کل رکوردهـا = ' . Category::count());
    }

    private function seedTags(int $count): void
    {
        $tagsList = [
            'لاراول', 'نکست‌جی‌اس', 'ری‌اکت', 'پی‌اچ‌پی', 'جاوااسکریپت', 'برنامه‌نویسی', 'پایتون', 'هوش_مصنوعی',
            'توسعه_وب', 'فرانت‌اند', 'بک‌اند', 'دیتابیس', 'مای‌اس‌کیوال', 'داکر', 'گیت', 'لینوکس', 'دیزاین_پترن',
            'امنیت', 'کلاود', 'کوبرنتیس', 'تایپ‌اسکریپت', 'تلویند', 'سی‌اس‌اس', 'اتومیشن', 'موبایل', 'فلاتر', 'ری‌اکت_نیتیو',
            'سوئیفت', 'کاتلین', 'اندروید', 'آیفون', 'سئو', 'تولید_محتوا', 'دیجیتال_مارکتینگ', 'گوگل', 'الگوریتم',
            'داده_کاوی', 'یادگیری_ماشین', 'دیپ_لرنینگ', 'چت_جی‌پstructure', 'پرامپت_نویسی', 'کسب_و_کار', 'استارتاپ',
            'سرمایه_گذاری', 'بورس', 'رمزارز', 'بیت_کوین', 'اتریوم', 'معماری_نرم_افزار', 'رست_ای_پی_ای', 'گراف_کیو_ال',
            'میکروسرویس', 'تست_نرم_افزار', 'چابک', 'اسکرام', 'روانشناسی', 'توسعه_فردی', 'مدیریت_زمان', 'موفقیت'
        ];

        foreach ($tagsList as $tagName) {
            if (Tag::count() >= $count) break;
            Tag::firstOrCreate(
                ['name' => $tagName],
                ['slug' => PersianSlug::unique($tagName)]
            );
        }

        while (Tag::count() < $count) {
            $randomTag = 'برچسب_' . Str::random(5);
            Tag::create([
                'name' => $randomTag,
                'slug' => PersianSlug::unique($randomTag),
            ]);
        }

        $this->command->info('مدل Tag: تعداد کل رکوردهـا = ' . Tag::count());
    }

    private function seedContents(int $count): void
    {
        $currentCount = Content::count();
        if ($currentCount >= $count) {
            $this->command->info('مدل Content: تعداد کل رکوردهـا = ' . $currentCount);
            return;
        }

        $users = User::all();
        $categories = Category::all();
        $tags = Tag::all();

        $titles = [
            'راهنمای جامع توسعه برنامه‌های کاربردی وب با لاراول',
            'بررسی نقش هوش مصنوعی در تحول دیجیتال کسب‌وکارها',
            '۱۰ نکته کلیدی برای بهبود سئو و رتبه گوگل در سال جدید',
            'آینده معماری میکرو‌سرویس‌ها و ابزارهای مدیریت آن',
            'اصول امنیت در طراحی API‌های RESTful',
            'چگونه یک استارتاپ موفق در حوزه فناوری راه اندازی کنیم؟',
            'مقایسه جامع بین React و Vue.js برای پروژه های سازمانی',
            'راهکارهای بهینه‌سازی دیتابیس MySQL در ترافیک‌های بالا',
            'تاثیر شبکه های اجتماعی بر سبک زندگی و سلامت روان',
            'معرفی بهترین گجت‌های هوشمند خانگی در سال ۲۰۲۶',
            'یادگیری ماشین به زبان ساده: مفاهیم و کاربردها',
            'راهنمای جامع مدیریت زمان برای برنامه‌نویسان و فریلنسرها',
            'تکنیک‌های مدرن CSS و Tailwind برای طراحی رابط کاربری',
            'چرا امنیت سایبری باید اولویت اصلی هر سازمان باشد؟',
            'بررسی وضعیت و آینده بازار ارزهای دیجیتال',
            'روش‌های بهینه‌سازی سرعت بارگذاری سایت‌های Next.js',
            'تاثیر روانشناسی رنگ‌ها در طراحی محصول و برندینگ',
            'راهنمای جامع تست‌نویسی اتوماتیک در پروژه‌های نرم‌افزاری',
            'معرفی ابزارهای برتر داکر و کوبرنتیس برای توسعه‌دهندگان',
            'نگاهی به فناوری‌های نوظهور در حوزه انرژی‌های تجدیدپذیر',
        ];

        $statuses = ['منتشر شده', 'منتشر شده', 'منتشر شده', 'در انتظار بررسی', 'پیش‌نویس', 'رد شده'];
        $types = ['مقاله', 'مقاله', 'خبر', 'صفحه'];

        $target = $count - $currentCount;

        for ($i = 0; $i < $target; $i++) {
            $baseTitle = $titles[$i % count($titles)] . ' (' . ($i + 1) . ')';
            $status = $statuses[array_rand($statuses)];
            $type = $types[array_rand($types)];
            $author = $users->random();
            $category = $categories->random();

            $bodyHtml = '<h2>مقدمه</h2><p>در دنیای امروز فناوری، آگاهی از جدیدترین متدولوژی‌ها و ابزارها اهمیت بسیار زیادی دارد. این مطلب به بررسی موضوع <strong>' . e($baseTitle) . '</strong> می‌پردازد.</p>' .
                '<h3>بخش اول: مفاهیم پایه</h3><p>برای شروع، باید الزامات زیرساختی و تعاریف اصلی را بشناسیم. رعایت استانداردها باعث افزایش کیفیت، کارایی و امنیت سیستم خواهد شد.</p>' .
                '<ul><li>اصل اول: طراحی ماژولار و قابل توسعه</li><li>اصل دوم: رعایت نکات امنیتی در تمام لایه‌ها</li><li>اصل سوم: تست و ارزیابی مستمر</li></ul>' .
                '<h3>نتیجه‌گیری</h3><p>با پیاده‌سازی این راهکارها می‌توانید خروجی بهتری در پروژه‌های خود داشته باشید.</p>';

            $content = Content::create([
                'title' => $baseTitle,
                'slug' => PersianSlug::unique($baseTitle),
                'body' => $bodyHtml,
                'excerpt' => 'خلاصه‌ای از ' . $baseTitle . ' به همراه نکات کلیدی و کاربردی.',
                'cover_image' => 'https://picsum.photos/seed/content_' . ($i + 100) . '/1200/630',
                'status' => $status,
                'type' => $type,
                'author_id' => $author->id,
                'category_id' => $category->id,
                'rejection_reason' => $status === 'رد شده' ? 'محتوا نیاز به بازبینی و افزودن منابع معتبر دارد.' : null,
                'published_at' => $status === 'منتشر شده' ? now()->subDays(rand(1, 100))->subHours(rand(0, 23)) : null,
                'meta_title' => $baseTitle . ' | سامانه مدیریت محتوا',
                'meta_description' => 'در این مقاله جامع با ' . $baseTitle . ' و کلیه جزئیات مربوط به آن آشنا شوید.',
                'canonical_url' => 'https://cms.local/articles/' . Str::random(10),
                'og_image' => 'https://picsum.photos/seed/og_' . ($i + 100) . '/1200/630',
                'schema_markup' => [
                    '@context' => 'https://schema.org',
                    '@type' => 'Article',
                    'headline' => $baseTitle,
                    'author' => ['@type' => 'Person', 'name' => $author->name],
                ],
                'views_count' => rand(10, 5000),
                'reading_time' => rand(3, 15) . ' دقیقه',
            ]);

            // Sync 2 to 5 random tags
            if ($tags->count() > 0) {
                $content->tags()->sync($tags->random(min(rand(2, 5), $tags->count()))->pluck('id')->toArray());
            }
        }

        $this->command->info('مدل Content: تعداد کل رکوردهـا = ' . Content::count());
    }

    private function seedContentVersions(int $count): void
    {
        $currentCount = ContentVersion::count();
        if ($currentCount >= $count) {
            $this->command->info('مدل ContentVersion: تعداد کل رکوردهـا = ' . $currentCount);
            return;
        }

        $contents = Content::all();
        $editors = User::all();

        $changeNotes = [
            'ویرایش املایی و نگارشی متن',
            'افزودن پاراگراف جدید درباره راه‌حل‌ها',
            'به‌روزرسانی تصاویر و لینک‌های منبع',
            'اصلاح عنوان و ساختار سئو',
            'بازنویسی بخش نتیجه‌گیری',
            'افزودن جدول مقایسه‌ای',
        ];

        $target = $count - $currentCount;

        for ($i = 0; $i < $target; $i++) {
            $content = $contents->random();
            $editor = $editors->random();

            ContentVersion::create([
                'content_id' => $content->id,
                'editor_id' => $editor->id,
                'version_number' => rand(1, 10),
                'title' => $content->title . ' (نسخه بازبینی شده)',
                'body' => $content->body . '<p><em>ویرایش شده در تاریخ ' . now()->subDays(rand(1, 30))->format('Y-m-d H:i') . '</em></p>',
                'change_note' => $changeNotes[array_rand($changeNotes)],
            ]);
        }

        $this->command->info('مدل ContentVersion: تعداد کل رکوردهـا = ' . ContentVersion::count());
    }

    private function seedContentAttachments(int $count): void
    {
        $currentCount = ContentAttachment::count();
        if ($currentCount >= $count) {
            $this->command->info('مدل ContentAttachment: تعداد کل رکوردهـا = ' . $currentCount);
            return;
        }

        $contents = Content::all();

        $types = [
            ['type' => 'document', 'ext' => 'pdf', 'mime' => 'application/pdf'],
            ['type' => 'image', 'ext' => 'jpg', 'mime' => 'image/jpeg'],
            ['type' => 'image', 'ext' => 'png', 'mime' => 'image/png'],
            ['type' => 'archive', 'ext' => 'zip', 'mime' => 'application/zip'],
            ['type' => 'document', 'ext' => 'docx', 'mime' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
        ];

        $target = $count - $currentCount;

        for ($i = 0; $i < $target; $i++) {
            $content = $contents->random();
            $t = $types[array_rand($types)];
            $fileName = 'file_' . Str::random(8) . '.' . $t['ext'];

            ContentAttachment::create([
                'content_id' => $content->id,
                'file_path' => 'uploads/attachments/' . $fileName,
                'original_name' => 'فایل_پیوست_' . ($i + 1) . '.' . $t['ext'],
                'mime_type' => $t['mime'],
                'file_size' => rand(50, 5000) * 1024,
                'type' => $t['type'],
            ]);
        }

        $this->command->info('مدل ContentAttachment: تعداد کل رکوردهـا = ' . ContentAttachment::count());
    }

    private function seedComments(int $count): void
    {
        $currentCount = Comment::count();
        if ($currentCount >= $count) {
            $this->command->info('مدل Comment: تعداد کل رکوردهـا = ' . $currentCount);
            return;
        }

        $contents = Content::all();
        $names = ['محسن مرادی', 'سارا احمدی', 'حامد طاهری', 'زهرا کیانی', 'داوود قاسمی', 'نرگس محمدی', 'امیرحسین رضایی', 'مهدیه کریمی', 'احسان نوری', 'یلدا خسروی'];
        $bodies = [
            'مطلب بسیار مفید و کاربردی بود، متشکرم از اشتراک‌گذاری.',
            'لطفاً در صورت امکان بخش دوم این آموزش را هم قرار دهید.',
            'سوال من این هست که آیا این روش روی نسخه‌های قدیمی‌تر هم پاسخگو هست؟',
            'عالی بود! خیلی وقت بود دنبال توضیحی به این سادگی و روانی می‌گشتم.',
            'با تشکر از نویسنده محترم، نکات کاملاً به‌روز و دقیق بودند.',
            'یک ابهام کوچیک در بخش دوم داشتم که اگر پاسخ بدید ممنون میشم.',
            'بسیار عالی و جامع. خسته نباشید به تیم تحریریه.',
        ];

        $target = $count - $currentCount;

        for ($i = 0; $i < $target; $i++) {
            $content = $contents->random();
            $name = $names[array_rand($names)];
            $email = Str::slug($name) . rand(10, 99) . '@gmail.com';

            Comment::create([
                'content_id' => $content->id,
                'name' => $name,
                'email' => $email,
                'body' => $bodies[array_rand($bodies)],
                'is_approved' => (bool) (rand(1, 5) > 1),
                'ip_address' => rand(1, 255) . '.' . rand(0, 255) . '.' . rand(0, 255) . '.' . rand(1, 255),
            ]);
        }

        $this->command->info('مدل Comment: تعداد کل رکوردهـا = ' . Comment::count());
    }

    private function seedMenuItems(int $count): void
    {
        $currentCount = MenuItem::count();
        if ($currentCount >= $count) {
            $this->command->info('مدل MenuItem: تعداد کل رکوردهـا = ' . $currentCount);
            return;
        }

        $locations = ['main', 'footer', 'sidebar', 'mobile'];
        $types = ['link', 'category', 'page'];
        $icons = ['home', 'book-open', 'newspaper', 'info', 'phone', 'grid', 'tag', 'user', 'shield', 'settings', 'bell', 'star', 'file-text'];

        $titles = [
            'صفحه اصلی', 'مقالات تازه', 'اخبار فناوری', 'هوش مصنوعی', 'برنامه‌نویسی وب',
            'توسعه موبایل', 'امنیت شبکه', 'درباره ما', 'تماس با ما', 'سوالات متداول',
            'حریم خصوصی', 'شرایط و قوانین', 'فرصت‌های شغلی', 'مجله تصویری', 'پادکست‌ها',
            'آموزش‌های ویدیویی', 'معرفی کتاب', 'گزارش‌های تخصصی', 'خدمات ما', 'تعرفه خدمات',
            'نمونه کارها', 'تیم ما', 'شرکای تجاری', 'وبلاگ رسمی', 'مرکز پشتیبانی'
        ];

        $target = $count - $currentCount;

        for ($i = 0; $i < $target; $i++) {
            $title = $titles[$i % count($titles)] . ($i >= count($titles) ? ' ' . ($i + 1) : '');
            $location = $locations[array_rand($locations)];
            $type = $types[array_rand($types)];

            MenuItem::create([
                'title' => $title,
                'url' => '/' . Str::slug($title) . '-' . rand(100, 999),
                'type' => $type,
                'parent_id' => null,
                'location' => $location,
                'sort_order' => $i,
                'is_active' => (bool) (rand(1, 10) > 1),
                'icon' => $icons[array_rand($icons)],
            ]);
        }

        $this->command->info('مدل MenuItem: تعداد کل رکوردهـا = ' . MenuItem::count());
    }

    private function seedPageViews(int $count): void
    {
        $currentCount = PageView::count();
        if ($currentCount >= $count) {
            $this->command->info('مدل PageView: تعداد کل رکوردهـا = ' . $currentCount);
            return;
        }

        $contents = Content::all();
        $countries = ['ایران', 'ایران', 'ایران', 'آلمان', 'آمریکا', 'کانادا', 'امارات', 'فرانسـه'];
        $cities = ['تهران', 'مشهد', 'اصفهان', 'شیراز', 'تبریز', 'کرج', 'قم', 'اهواز'];
        $userAgents = [
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
            'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1',
            'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.6099.210 Mobile Safari/537.36',
        ];

        $referers = [
            'https://www.google.com',
            'https://www.bing.com',
            'https://t.me',
            'https://l.instagram.com',
            'https://torob.com',
            'مستقیم',
        ];

        $target = $count - $currentCount;

        for ($i = 0; $i < $target; $i++) {
            $content = $contents->random();

            PageView::create([
                'content_id' => $content->id,
                'ip_address' => rand(1, 255) . '.' . rand(0, 255) . '.' . rand(0, 255) . '.' . rand(1, 255),
                'user_agent' => $userAgents[array_rand($userAgents)],
                'referer' => $referers[array_rand($referers)],
                'session_id' => Str::random(32),
                'country' => $countries[array_rand($countries)],
                'city' => $cities[array_rand($cities)],
                'created_at' => now()->subDays(rand(0, 30))->subMinutes(rand(0, 1440)),
            ]);
        }

        $this->command->info('مدل PageView: تعداد کل رکوردهـا = ' . PageView::count());
    }
}
