<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('site_settings', function (Blueprint $table) {
            $table->string('services_title', 500)->nullable()->after('custom_js');
            $table->string('services_subtitle', 500)->nullable()->after('services_title');
            $table->string('services_icon', 500)->nullable()->after('services_subtitle');
            $table->text('services_body')->nullable()->after('services_icon');
        });
    }

    public function down(): void
    {
        Schema::table('site_settings', function (Blueprint $table) {
            $table->dropColumn(['services_title', 'services_subtitle', 'services_icon', 'services_body']);
        });
    }
};
