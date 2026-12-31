<?php

namespace Database\Seeders;

use App\Helpers\PersianSlug;
use App\Models\Service;
use App\Models\ServiceSection;
use Illuminate\Database\Seeder;

class ServiceSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Services data extracted from services/app.js lines 17-78
        $services = [
            [
                'title' => 'پایپ‌لاین فاین‌تیون',
                'en_title' => 'FINE-TUNING PIPELINE',
                'description' => 'سفارشی‌سازی و تنظیم دقیق مدل‌های زبانی برای کاربردهای تخصصی و داده‌های اختصاصی.',
                'details' => 'یک مسیر متمرکز برای مدیریت فرآیند تنظیم دقیق مدل؛ از آماده‌سازی داده و انتخاب تنظیمات تا اجرای آموزش و بررسی خروجی‌ها.',
                'icon' => 'layers',
                'category' => 'توسعه مدل',
                'filter' => 'model',
                'uses' => [
                    'انتخاب مدل پایه و آماده‌سازی داده آموزشی',
                    'پیکربندی و اجرای مراحل فاین‌تیون',
                    'بررسی خروجی و نتیجه آموزش'
                ],
                'sort_order' => 1,
            ],
            [
                'title' => 'پایپ‌لاین بنچمارک',
                'en_title' => 'BENCHMARK PIPELINE',
                'description' => 'ارزیابی ساخت‌یافته و مقایسه عملکرد مدل‌ها با معیارها و مجموعه‌آزمون‌های مشخص.',
                'details' => 'سامانه‌ای برای اجرای ارزیابی‌های قابل تکرار و مشاهده و مقایسه نتایج مدل‌ها در سناریوهای مختلف.',
                'icon' => 'chart',
                'category' => 'ارزیابی مدل',
                'filter' => 'model',
                'uses' => [
                    'تعریف سناریو و مجموعه‌آزمون',
                    'مقایسه عملکرد مدل‌ها و خروجی‌ها',
                    'بررسی سنجه‌ها و گزارش نتایج'
                ],
                'sort_order' => 2,
            ],
            [
                'title' => 'تبدیل گفتار به متن',
                'en_title' => 'ASR SPEECH TO TEXT',
                'description' => 'تبدیل محتوای صوتی به متن فارسی، مناسب برای استفاده در جریان‌های کاری و پژوهشی.',
                'details' => 'سرویس تشخیص خودکار گفتار برای تبدیل فایل صوتی و صدای ضبط‌شده به متن؛ ورودی و خروجی دقیق طبق مستندات سرویس تعیین می‌شود.',
                'icon' => 'wave',
                'category' => 'پردازش صوت',
                'filter' => 'media',
                'uses' => [
                    'پیاده‌سازی محتوای صوتی و گفت‌وگوها',
                    'پردازش صوت در سامانه‌های سازمانی',
                    'استفاده از نتایج در تحلیل متن و جست‌وجو'
                ],
                'sort_order' => 3,
                'link' => 'https://ai.ismc.ir/asr/',
            ],
            [
                'title' => 'استخراج متن از تصویر',
                'en_title' => 'OCR DOCUMENT INTELLIGENCE',
                'description' => 'استخراج متن از تصاویر و اسناد اسکن‌شده برای تبدیل محتوای تصویری به داده قابل پردازش.',
                'details' => 'بخش OCR برای دریافت تصویر و اسناد و استخراج محتوای متنی آن‌ها طراحی شده است. ویژگی‌های دقیق پس از اتصال سرویس ثبت می‌شوند.',
                'icon' => 'scan',
                'category' => 'پردازش سند',
                'filter' => 'media',
                'uses' => [
                    'تبدیل سند اسکن‌شده به متن',
                    'آماده‌سازی محتوای استخراج‌شده برای جست‌وجو',
                    'پردازش متن در گردش‌کارهای دیجیتال'
                ],
                'sort_order' => 4,
                'link' => 'https://ai.ismc.ir/ocr/',
            ],
            [
                'title' => 'سامانه ارزیابی و بنچمارک RAG',
                'en_title' => 'RAG BENCHMARK PLATFORM',
                'description' => 'آزمایش، ارزیابی و مقایسه معماری‌های بازیابی دانش و تولید پاسخ مبتنی بر اسناد.',
                'details' => 'بستر تخصصی ارزیابی عملکرد سامانه‌های RAG با استفاده از مجموعه‌داده‌های اختصاصی، معیارهای ارزیابی و گزارش‌های تحلیلی.',
                'icon' => 'file-search',
                'category' => 'بازیابی و ارزیابی دانش',
                'filter' => 'platform',
                'uses' => [
                    'ساخت و مدیریت مجموعه‌داده‌های ارزیابی',
                    'تولید هوشمند سؤال از اسناد',
                    'آزمایش معماری‌های مختلف RAG',
                    'ارزیابی دقت و کیفیت پاسخ‌ها',
                    'مقایسه عملکرد معماری‌ها',
                    'تحلیل نتایج و گزارش‌های گرافیکی'
                ],
                'sort_order' => 5,
                'link' => 'https://ai.ismc.ir/ragbench/',
            ],
            [
                'title' => 'مرکز مدل‌های زبانی',
                'en_title' => 'LLMHUB MODEL WORKSPACE',
                'description' => 'فضای یکپارچه برای کار با مدل‌های زبانی و استفاده از امکانات آن‌ها در یک محیط متمرکز.',
                'details' => 'دروازه مرکزی تعامل با مدل‌های زبان و امکانات مرتبط؛ دسترسی و قابلیت‌ها بر اساس سیاست‌های سامانه اصلی تعیین می‌شود.',
                'icon' => 'boxes',
                'category' => 'دسترسی به مدل‌ها',
                'filter' => 'platform',
                'uses' => [
                    'گفت‌وگو و آزمایش مدل‌های موجود',
                    'مدیریت نقطه ورود به مدل‌های مختلف',
                    'استفاده در پروژه‌ها و کارهای روزمره'
                ],
                'sort_order' => 6,
                'link' => 'https://llmhub.ai.ismc.ir/',
            ],
            [
                'title' => 'پایپ‌لاین تولید داده',
                'en_title' => 'DATASET GENERATION PIPELINE',
                'description' => 'آماده‌سازی، تولید و سازمان‌دهی داده‌های موردنیاز برای آموزش، آزمون و توسعه مدل‌ها.',
                'details' => 'فرآیند تهیه و مدیریت داده برای استفاده در چرخه توسعه و ارزیابی مدل‌های هوش مصنوعی.',
                'icon' => 'database',
                'category' => 'تولید داده',
                'filter' => 'model',
                'uses' => [
                    'تولید و آماده‌سازی مجموعه‌داده',
                    'ساخت داده‌های آموزشی و ارزیابی',
                    'بررسی ساختار و کیفیت داده'
                ],
                'sort_order' => 7,
            ],
            [
                'title' => 'دروازه API مدل‌ها',
                'en_title' => 'AI MODEL API GATEWAY',
                'description' => 'مسیر یکپارچه اتصال به مدل‌های هوش مصنوعی برای استفاده در نرم‌افزارها و سامانه‌ها.',
                'details' => 'معرفی دروازه دسترسی مبتنی بر API به مدل‌ها و سرویس‌ها؛ نشانی API و نحوه احراز هویت از سامانه اصلی دریافت می‌شود.',
                'icon' => 'cloud',
                'category' => 'زیرساخت و یکپارچه‌سازی',
                'filter' => 'platform',
                'uses' => [
                    'اتصال برنامه‌ها به مدل‌های هوش مصنوعی',
                    'استفاده از رابط‌های برنامه‌نویسی سازگار',
                    'یکپارچه‌سازی خدمات AI در محصولات'
                ],
                'sort_order' => 8,
            ],
            [
                'title' => 'سامانه RAG',
                'en_title' => 'RAG SYSTEM',
                'description' => 'سامانه بازیابی و تولید پاسخ مبتنی بر اسناد برای پرسش و پاسخ تخصصی.',
                'details' => 'پلتفرم RAG برای جست‌وجوی بازیابی دانش و تولید پاسخ مبتنی بر اسناد؛ جزئیات کامل پس از اتصال سرویس در پنل مدیریت ثبت می‌شود.',
                'icon' => 'file-search',
                'category' => 'بازیابی و تولید دانش',
                'filter' => 'platform',
                'uses' => [
                    'پرسش و پاسخ از اسناد',
                    'بازیابی دانش سازمانی',
                    'تولید پاسخ مبتنی بر منبع',
                ],
                'sort_order' => 9,
                'link' => 'https://rag.ai.ismc.ir/',
            ],
        ];

        // Create services
        foreach ($services as $serviceData) {
            Service::create([
                'title' => $serviceData['title'],
                'en_title' => $serviceData['en_title'] ?? null,
                'slug' => PersianSlug::make($serviceData['title']),
                'description' => $serviceData['description'],
                'details' => $serviceData['details'],
                'icon' => $serviceData['icon'],
                'category' => $serviceData['category'],
                'filter' => $serviceData['filter'],
                'uses' => $serviceData['uses'],
                'link' => $serviceData['link'] ?? null,
                'is_active' => true,
                'sort_order' => $serviceData['sort_order'],
            ]);
        }

        // Service sections data extracted from services/index.html
        // Hero section (lines 82-103)
        ServiceSection::create([
            'section_type' => 'hero',
            'title' => 'خدمات هوش مصنوعی برای توسعه، ارزیابی و استقرار',
            'subtitle' => 'از تولید و آماده‌سازی داده تا تنظیم دقیق مدل‌ها، ارزیابی عملکرد و استفاده از راهکارهای هوشمند؛ همه خدمات تخصصی را در یک مسیر یکپارچه کشف کنید.',
            'content' => [
                'eyebrow' => 'مرکز خدمات هوش مصنوعی ISMC',
                'buttons' => [
                    ['text' => 'مشاهده خدمات', 'href' => '#services', 'style' => 'gold'],
                    ['text' => 'چطور شروع کنیم؟', 'href' => '#workflow', 'style' => 'outline'],
                ],
                'tags' => [
                    ['icon' => 'layers', 'text' => '۹ خدمت معرفی‌شده'],
                    ['icon' => 'building', 'text' => 'راهکارهای سازمانی'],
                    ['icon' => 'code', 'text' => 'API & AI'],
                ],
                'image' => '/services/assets/ai-core.png',
                'image_alt' => 'تصویر مفهومی تراشه هوش مصنوعی با نور طلایی و ابزارهای پیرامون',
            ],
            'is_active' => true,
            'sort_order' => 1,
        ]);

        // Advantages section (lines 127-141)
        ServiceSection::create([
            'section_type' => 'advantages',
            'title' => 'طراحی‌شده برای نیازهای واقعی',
            'subtitle' => 'از جریان کار پژوهشگر تا یکپارچه‌سازی سرویس‌های هوش مصنوعی در سامانه‌های سازمانی.',
            'content' => [
                'items' => [
                    [
                        'icon' => 'zap',
                        'title' => 'شروع آسان‌تر',
                        'description' => 'ورود متمرکز به ابزارهای مختلف از یک مسیر مشخص.',
                    ],
                    [
                        'icon' => 'layers',
                        'title' => 'چرخه کامل هوش مصنوعی',
                        'description' => 'از آماده‌سازی داده تا ارزیابی و بهره‌برداری از مدل.',
                    ],
                    [
                        'icon' => 'building',
                        'title' => 'کاربردهای سازمانی',
                        'description' => 'معرفی راهکارهای قابل استفاده در پروژه‌های تخصصی.',
                    ],
                    [
                        'icon' => 'headset',
                        'title' => 'مسیر روشن دسترسی',
                        'description' => 'مشاهده توضیحات هر سرویس و مسیر ورود یا درخواست دسترسی.',
                    ],
                ],
            ],
            'is_active' => true,
            'sort_order' => 2,
        ]);

        // Workflow section (lines 143-148)
        ServiceSection::create([
            'section_type' => 'workflow',
            'title' => 'از انتخاب سرویس تا شروع کار',
            'subtitle' => 'سرویس موردنظر را پیدا کنید، قابلیت‌هایش را بررسی کنید و از طریق لینک اختصاصی یا مسیر دسترسی اعلام‌شده وارد شوید.',
            'content' => [
                'steps' => [
                    [
                        'number' => '۰۱',
                        'title' => 'جست‌وجو و انتخاب',
                        'description' => 'با فیلترها سرویس مناسب را پیدا کنید.',
                    ],
                    [
                        'number' => '۰۲',
                        'title' => 'بررسی جزئیات',
                        'description' => 'کاربردها و قابلیت‌ها را در کارت سرویس ببینید.',
                    ],
                    [
                        'number' => '۰۳',
                        'title' => 'ورود یا درخواست دسترسی',
                        'description' => 'از مسیر تأییدشده سرویس استفاده کنید.',
                    ],
                ],
                'link' => ['text' => 'مرور سرویس‌ها', 'href' => '#services'],
            ],
            'is_active' => true,
            'sort_order' => 3,
        ]);

        // CTA section (lines 150-152)
        ServiceSection::create([
            'section_type' => 'cta',
            'title' => 'آینده را با ابزارهای هوشمند بسازید.',
            'subtitle' => 'همه خدمات این مجموعه در یک نمای واحد؛ سرویس‌های جدید نیز می‌توانند به همین صفحه اضافه شوند.',
            'content' => [
                'eyebrow' => 'همراه مسیر نوآوری',
                'button' => [
                    'text' => 'کاوش خدمات',
                    'href' => '#services',
                    'style' => 'gold',
                ],
            ],
            'is_active' => true,
            'sort_order' => 4,
        ]);
    }
}