<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // سکرت TOTP برای Google Authenticator (کد ۶۰ ثانیه‌ای)
            $table->text('two_factor_secret')->nullable()->after('two_factor_enabled');
            // زمان تأیید فعال‌سازی (بعد از اولین کد معتبر)
            $table->timestamp('two_factor_confirmed_at')->nullable()->after('two_factor_secret');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['two_factor_secret', 'two_factor_confirmed_at']);
        });
    }
};
