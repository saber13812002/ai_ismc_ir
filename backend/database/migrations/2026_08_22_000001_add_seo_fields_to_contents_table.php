<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('contents', function (Blueprint $table) {
            $table->string('meta_title')->nullable()->after('excerpt');
            $table->text('meta_description')->nullable()->after('meta_title');
            $table->string('canonical_url')->nullable()->after('meta_description');
            $table->string('og_image')->nullable()->after('canonical_url');
            $table->json('schema_markup')->nullable()->after('og_image');
            $table->integer('views_count')->default(0)->after('schema_markup');
            $table->string('reading_time')->nullable()->after('views_count');
        });
    }

    public function down(): void
    {
        Schema::table('contents', function (Blueprint $table) {
            $table->dropColumn([
                'meta_title', 'meta_description', 'canonical_url',
                'og_image', 'schema_markup', 'views_count', 'reading_time',
            ]);
        });
    }
};
