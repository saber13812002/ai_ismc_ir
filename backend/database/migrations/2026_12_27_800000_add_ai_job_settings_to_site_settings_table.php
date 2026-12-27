<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('site_settings', function (Blueprint $table) {
            if (!Schema::hasColumn('site_settings', 'ai_related_articles_prompt')) {
                $table->text('ai_related_articles_prompt')->nullable();
            }
            if (!Schema::hasColumn('site_settings', 'ai_tag_suggestions_prompt')) {
                $table->text('ai_tag_suggestions_prompt')->nullable();
            }
            if (!Schema::hasColumn('site_settings', 'ai_nightly_job_hour')) {
                $table->integer('ai_nightly_job_hour')->default(3);
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('site_settings', function (Blueprint $table) {
            $table->dropColumn(['ai_related_articles_prompt', 'ai_tag_suggestions_prompt', 'ai_nightly_job_hour']);
        });
    }
};