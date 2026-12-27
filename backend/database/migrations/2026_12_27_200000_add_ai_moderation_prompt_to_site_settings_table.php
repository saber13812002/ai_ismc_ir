<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('site_settings', function (Blueprint $table) {
            $table->boolean('ai_moderation_enabled')->default(false)->after('services_body');
            $table->text('ai_moderation_master_prompt')->nullable()->after('ai_moderation_enabled');
        });
    }

    public function down(): void
    {
        Schema::table('site_settings', function (Blueprint $table) {
            $table->dropColumn(['ai_moderation_enabled', 'ai_moderation_master_prompt']);
        });
    }
};