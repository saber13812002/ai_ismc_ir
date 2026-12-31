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
                'details' => 'سرویس تشخیص خودکار گفتار برای تبدیل فایل صوتی و صدای ضبط‌شده به متن؛ ورودی و خروجی دقیق طبق مستندات سرویس تعیین می‌شود. این «سرویس» برای کاربران وب/پنل و API و پردازش دسته‌ای و تخصصی طراحی شده است؛ برای استفاده سریع و گفت‌وگویی در پیام‌رسان‌ها (با پشتیبانی از ورودی ویدئو) از «ربات تبدیل صوت به متن» استفاده کنید.',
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
            // ── خدمات جدید (افزوده‌شده 2026-12-31) ──
            [
                'title' => 'ربات تبدیل صوت و فیلم به متن',
                'en_title' => 'VOICE & VIDEO TO TEXT BOT',
                'description' => 'ربات تبدیل صوت و فیلم به متن در تلگرام و بله؛ دسترسی سریع و گفت‌وگویی با پشتیبانی از ورودی ویدئو.',
                'details' => 'ربات تبدیل صوت و فیلم به متن از طریق تلگرام (@Ismc_asr_bot) و بله (ble.ir/Ismc_asr_bot) در دسترس است و از ورودی ویدئو نیز پشتیبانی می‌کند. تفاوت با «سرویس تبدیل گفتار به متن»: سرویس برای کاربران وب/پنل و API و پردازش دسته‌ای و تخصصی است، در حالی که ربات برای دسترسی فوری و چتی در پیام‌رسان‌های تلگرام و بله طراحی شده است.',
                'icon' => 'headset',
                'category' => 'ربات و دستیار هوشمند',
                'filter' => 'media',
                'uses' => [
                    'تبدیل صوت و فیلم به متن در تلگرام و بله',
                    'استفاده سریع و تعاملی بدون نیاز به پنل',
                    'پاسخ‌گویی و پردازش لحظه‌ای فایل‌های صوتی/تصویری',
                ],
                'sort_order' => 10,
                // تأییدشده توسط کاربر 2026-12-31 — تلگرام و بله
                'link' => 'https://t.me/Ismc_asr_bot',
                'is_published' => true,
                'access_mode' => 'public',
            ],
            [
                'title' => 'سایت رادیو',
                'en_title' => 'ISMC RADIO',
                'description' => 'سایت رادیو با محتوای صوتی، رادیو معارف و ایران‌صدا؛ پخش زنده و آرشیو صوتی.',
                'details' => 'سایت رادیو برای پخش محتوای صوتی، رادیو معارف و ایران‌صدا و برنامه‌های زنده طراحی شده است. دسترسی از نشانی radio.ai.ismc.ir ممکن است.',
                'icon' => 'wave',
                'category' => 'رسانه',
                'filter' => 'media',
                'uses' => [
                    'پخش محتوای صوتی و برنامه‌ها',
                    'دسترسی به آرشیو صوتی',
                    'رادیو معارف و ایران‌صدا',
                ],
                'sort_order' => 11,
                // تأییدشده توسط کاربر 2026-12-31
                'link' => 'https://radio.ai.ismc.ir/',
                'is_published' => true,
                'access_mode' => 'public',
            ],
            [
                'title' => 'سایت رگ تقریرات',
                'en_title' => 'TAGHRIRAT RAG',
                'description' => 'سامانه بازیابی دانش و پاسخ‌گویی مبتنی بر اسناد تقریرات.',
                'details' => 'سامانه RAG برای جست‌وجو و پرسش و پاسخ از کتابخانه تقریرات؛ دسترسی از نشانی taghrir.ai.ismc.ir ممکن است.',
                'icon' => 'file-search',
                'category' => 'بازیابی و تولید دانش',
                'filter' => 'platform',
                'uses' => [
                    'پرسش و پاسخ از تقریرات',
                    'بازیابی دانش حوزوی',
                ],
                'sort_order' => 12,
                // تأییدشده توسط کاربر 2026-12-31
                'link' => 'https://taghrir.ai.ismc.ir/',
                'is_published' => true,
                'access_mode' => 'public',
            ],
            [
                'title' => 'سایت رگ مصباح',
                'en_title' => 'MESBAH RAG',
                'description' => 'سامانه بازیابی دانش و پاسخ‌گویی مبتنی بر اسناد مصباح.',
                'details' => 'سامانه RAG برای جست‌وجو و پرسش و پاسخ از مجموعه مصباح؛ دسترسی از نشانی mesbah.ai.ismc.ir ممکن است.',
                'icon' => 'file-search',
                'category' => 'بازیابی و تولید دانش',
                'filter' => 'platform',
                'uses' => [
                    'پرسش و پاسخ از مصباح',
                    'بازیابی دانش تخصصی',
                ],
                'sort_order' => 13,
                // تأییدشده توسط کاربر 2026-12-31
                'link' => 'https://mesbah.ai.ismc.ir/',
                'is_published' => true,
                'access_mode' => 'public',
            ],
            [
                'title' => 'سایت رگ علوم عقلی',
                'en_title' => 'RATIONAL SCIENCES RAG',
                'description' => 'سامانه بازیابی دانش و پاسخ‌گویی مبتنی بر اسناد علوم عقلی.',
                'details' => 'سامانه RAG برای جست‌وجو و پرسش و پاسخ از مجموعه علوم عقلی؛ دسترسی از نشانی eiis.ai.ismc.ir ممکن است.',
                'icon' => 'file-search',
                'category' => 'بازیابی و تولید دانش',
                'filter' => 'platform',
                'uses' => [
                    'پرسش و پاسخ از علوم عقلی',
                    'بازیابی دانش فلسفی و کلامی',
                ],
                'sort_order' => 14,
                // تأییدشده توسط کاربر 2026-12-31
                'link' => 'https://eiis.ai.ismc.ir/',
                'is_published' => true,
                'access_mode' => 'public',
            ],
            [
                'title' => 'سایت هوش مصنوعی NLO',
                'en_title' => 'NLO AI PLATFORM',
                'description' => 'سامانه هوش مصنوعی NLO؛ معرفی سرویس در حال آماده‌سازی.',
                'details' => 'سامانه هوش مصنوعی NLO در حال آماده‌سازی و توسعه است. این سرویس هنوز پابلیک نشده و نشانی عمومی آن منتشر نمی‌شود؛ اطلاعات تکمیلی پس از اعلام رسمی توسط تیم فنی ثبت می‌شود.',
                'icon' => 'spark',
                'category' => 'سامانه هوش مصنوعی',
                'filter' => 'platform',
                'uses' => [
                    'معرفی خدمات هوش مصنوعی NLO',
                    'دریافت اطلاع‌رسانی از راهکارهای نوین',
                ],
                'sort_order' => 15,
                // عمداً بدون لینک عمومی — کاربر خواستار «پابلیک نیست»
                'link' => null,
                'is_published' => false,
                'access_mode' => 'private',
            ],
            [
                'title' => 'سایت رگ تهذیب',
                'en_title' => 'TAHZIB RAG',
                'description' => 'سامانه بازیابی دانش و پاسخ‌گویی مبتنی بر اسناد تهذیب.',
                'details' => 'سامانه RAG برای جست‌وجو و پرسش و پاسخ از مجموعه تهذیب؛ به‌زودی منتشر می‌شود. نشانی و جزئیات کامل پس از انتشار در پنل مدیریت ثبت می‌شود.',
                'icon' => 'file-search',
                'category' => 'بازیابی و تولید دانش',
                'filter' => 'platform',
                'uses' => [
                    'پرسش و پاسخ از تهذیب',
                    'بازیابی دانش تخصصی',
                ],
                'sort_order' => 16,
                // عمداً بدون لینک — وضعیت «به زودی»
                'link' => null,
                'is_published' => false,
                'access_mode' => 'coming_soon',
            ],
            [
                'title' => 'سایت رگ مهارت‌خانه طلاب',
                'en_title' => 'SKILLS HOUSE RAG',
                'description' => 'سامانه بازیابی دانش و پاسخ‌گویی مبتنی بر مهارت‌خانه طلاب.',
                'details' => 'سامانه RAG برای جست‌وجو و پرسش و پاسخ از مهارت‌خانه طلاب؛ به‌زودی منتشر می‌شود. نشانی و جزئیات کامل پس از انتشار در پنل مدیریت ثبت می‌شود.',
                'icon' => 'file-search',
                'category' => 'بازیابی و تولید دانش',
                'filter' => 'platform',
                'uses' => [
                    'پرسش و پاسخ از مهارت‌خانه طلاب',
                    'بازیابی محتوای آموزشی و مهارتی',
                ],
                'sort_order' => 17,
                // عمداً بدون لینک — وضعیت «به زودی»
                'link' => null,
                'is_published' => false,
                'access_mode' => 'coming_soon',
            ],
            [
                'title' => 'سرویس هوش مصنوعی آنتولوژی‌میکر (Ontology Maker)',
                'en_title' => 'ONTOLOGY MAKER',
                'description' => 'سرویس هوش مصنوعی برای ساخت و توسعه آنتولوژی‌ها از داده‌های متنی.',
                'details' => 'سرویس آنتولوژی‌میکر برای استخراج مفاهیم، روابط و ساختار دانش از متن و ساخت آنتولوژی استفاده می‌شود. جزئیات کامل پس از اتصال سرویس در پنل مدیریت ثبت می‌شود.',
                'icon' => 'boxes',
                'category' => 'ابزار دانش و آنتولوژی',
                'filter' => 'model',
                'uses' => [
                    'استخراج مفاهیم و روابط از متن',
                    'ساخت آنتولوژی سازمانی',
                    'مدل‌سازی دانش برای جست‌وجو و پرسش و پاسخ',
                ],
                'sort_order' => 18,
                // نشانی سرویس تأیید نشده — نیازمند تکمیل از کاربر
                'link' => null,
                'is_published' => false,
                'access_mode' => 'coming_soon',
            ],
            [
                'title' => 'ابزار متخصص آنتولوژی (ساخت آنتولوژی)',
                'en_title' => 'ONTOLOGY SPECIALIST TOOL',
                'description' => 'ابزار تخصصی ساخت آنتولوژی برای متخصصان دانش‌نامه و مهندسان دانش.',
                'details' => 'ابزار متخصص آنتولوژی برای طراحی، ویرایش و توسعه آنتولوژی در کنار سرویس آنتولوژی‌میکر ارائه می‌شود؛ جزئیات کامل پس از اتصال سرویس در پنل مدیریت ثبت می‌شود.',
                'icon' => 'boxes',
                'category' => 'ابزار دانش و آنتولوژی',
                'filter' => 'model',
                'uses' => [
                    'طراحی آنتولوژی توسط متخصص',
                    'مدیریت مفاهیم و روابط',
                    'توسعه ساختار دانش در پروژه‌ها',
                ],
                'sort_order' => 19,
                // نشانی سرویس تأیید نشده — نیازمند تکمیل از کاربر
                'link' => null,
                'is_published' => false,
                'access_mode' => 'coming_soon',
            ],
        ];

        // رکوردهای قدیمی/جایگزین‌شده که دیگر نباید نمایش داده شوند.
        // «ربات تبدیل صوت به متن (و فیلم به متن)» با رکورد جدیدتر
        // «ربات تبدیل صوت و فیلم به متن» (لینک تأییدشده تلگرام/بله) جایگزین شده است.
        $retiredTitles = [
            'ربات تبدیل صوت به متن (و فیلم به متن)',
        ];
        Service::whereIn('title', $retiredTitles)->update(['is_active' => false]);

        // Create services (idempotent: updateOrCreate by slug to avoid
        // duplicate-key failures on re-run; also carries the new
        // publish-management fields).
        foreach ($services as $serviceData) {
            Service::updateOrCreate(
                ['slug' => PersianSlug::make($serviceData['title'])],
                [
                    'title' => $serviceData['title'],
                    'en_title' => $serviceData['en_title'] ?? null,
                    'description' => $serviceData['description'],
                    'details' => $serviceData['details'],
                    'icon' => $serviceData['icon'],
                    'category' => $serviceData['category'],
                    'filter' => $serviceData['filter'],
                    'uses' => $serviceData['uses'],
                    'link' => $serviceData['link'] ?? null,
                    'is_active' => true,
                    'sort_order' => $serviceData['sort_order'],
                    'is_published' => $serviceData['is_published'] ?? true,
                    'published_at' => $serviceData['published_at'] ?? null,
                    'access_mode' => $serviceData['access_mode'] ?? null,
                ]
            );
        }

        // Service sections data extracted from services/index.html
        // Hero section (lines 82-103)
        ServiceSection::updateOrCreate(
            ['section_type' => 'hero'],
            [
                'title' => 'خدمات هوش مصنوعی برای توسعه، ارزیابی و استقرار',
                'subtitle' => 'از تولید و آماده‌سازی داده تا تنظیم دقیق مدل‌ها، ارزیابی عملکرد و استفاده از راهکارهای هوشمند؛ همه خدمات تخصصی را در یک مسیر یکپارچه کشف کنید.',
                'content' => [
                    'eyebrow' => 'مرکز خدمات هوش مصنوعی ISMC',
                    'buttons' => [
                        ['text' => 'مشاهده خدمات', 'href' => '#services', 'style' => 'gold'],
                        ['text' => 'چطور شروع کنیم؟', 'href' => '#workflow', 'style' => 'outline'],
                    ],
                    'tags' => [
                        ['icon' => 'layers', 'text' => '۱۹ خدمت معرفی‌شده'],
                        ['icon' => 'building', 'text' => 'راهکارهای سازمانی'],
                        ['icon' => 'code', 'text' => 'API & AI'],
                    ],
                    'image' => '/services/assets/ai-core.png',
                    'image_alt' => 'تصویر مفهومی تراشه هوش مصنوعی با نور طلایی و ابزارهای پیرامون',
                ],
                'is_active' => true,
                'sort_order' => 1,
            ]
        );

        // Advantages section (lines 127-141)
        ServiceSection::updateOrCreate(
            ['section_type' => 'advantages'],
            [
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
            ]
        );

        // Workflow section (lines 143-148)
        ServiceSection::updateOrCreate(
            ['section_type' => 'workflow'],
            [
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
            ]
        );

        // CTA section (lines 150-152)
        ServiceSection::updateOrCreate(
            ['section_type' => 'cta'],
            [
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
            ]
        );
    }
}