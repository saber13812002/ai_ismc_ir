<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // نام کاربری برای ورود
            $table->string('username')->nullable()->unique()->after('name');

            // ورود دومرحله‌ای (کد ارسال‌شده با ایمیل)
            $table->boolean('two_factor_enabled')->default(false)->after('status');
            $table->string('two_factor_code', 10)->nullable()->after('two_factor_enabled');
            $table->timestamp('two_factor_expires_at')->nullable()->after('two_factor_code');

            // آخرین ورود
            $table->timestamp('last_login_at')->nullable()->after('two_factor_expires_at');
            $table->string('last_login_ip', 45)->nullable()->after('last_login_at');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'username',
                'two_factor_enabled',
                'two_factor_code',
                'two_factor_expires_at',
                'last_login_at',
                'last_login_ip',
            ]);
        });
    }
};
