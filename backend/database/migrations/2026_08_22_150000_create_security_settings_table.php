<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('security_settings', function (Blueprint $table) {
            $table->id();

            // Rate Limiting
            $table->integer('login_rate_limit')->default(5)->comment('تعداد مجاز ورود در دقیقه');
            $table->integer('login_rate_decay')->default(1)->comment('دوره زمانی (دقیقه) برای محدودیت ورود');
            $table->integer('twofa_rate_limit')->default(10)->comment('تعداد مجاز تأیید ۲FA در دقیقه');
            $table->integer('upload_rate_limit')->default(20)->comment('تعداد مجاز آپلود در دقیقه');
            $table->integer('api_rate_limit')->default(120)->comment('تعداد مجاز درخواست API در دقیقه');

            // reCAPTCHA
            $table->boolean('recaptcha_enabled')->default(false)->comment('فعال بودن کپچا');
            $table->string('recaptcha_site_key', 200)->nullable()->comment('کلید سایت reCAPTCHA');
            $table->string('recaptcha_secret_key', 200)->nullable()->comment('کلید مخفی reCAPTCHA');
            $table->float('recaptcha_min_score')->default(0.5)->comment('حداقل امتیاز کپچا (0 تا 1)');

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('security_settings');
    }
};
