<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * Adds publish-management fields to the services table:
     * - is_published: controls whether the service is publicly listed
     * - published_at: nullable; when is_published=false holds the scheduled
     *   publish date so the site can show «تاریخ انتشار: ...» / «به زودی»
     * - access_mode: optional clean discriminator (public|private|coming_soon)
     *   used by the UI to distinguish link display, «پابلیک نیست» and «به زودی»
     */
    public function up(): void
    {
        Schema::table('services', function (Blueprint $table) {
            $table->boolean('is_published')->default(true)->after('is_active');
            $table->timestamp('published_at')->nullable()->after('is_published');
            $table->string('access_mode', 20)->nullable()->after('published_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('services', function (Blueprint $table) {
            $table->dropColumn(['is_published', 'published_at', 'access_mode']);
        });
    }
};