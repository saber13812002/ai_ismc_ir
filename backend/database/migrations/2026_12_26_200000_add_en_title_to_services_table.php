<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * English subtitles for the seeded services, keyed by Persian title.
     * Mirrors the `en` field of the legacy static services page.
     */
    private const EN_TITLES = [
        'پایپ‌لاین فاین‌تیون' => 'FINE-TUNING PIPELINE',
        'پایپ‌لاین بنچمارک' => 'BENCHMARK PIPELINE',
        'تبدیل گفتار به متن' => 'ASR · SPEECH TO TEXT',
        'استخراج متن از تصویر' => 'OCR · DOCUMENT INTELLIGENCE',
        'سامانه ارزیابی و بنچمارک RAG' => 'RAG BENCHMARK PLATFORM',
        'مرکز مدل‌های زبانی' => 'LLMHUB · MODEL WORKSPACE',
        'پایپ‌لاین تولید داده' => 'DATASET GENERATION PIPELINE',
        'دروازه API مدل‌ها' => 'AI MODEL API GATEWAY',
    ];

    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('services', function (Blueprint $table) {
            $table->string('en_title')->nullable()->after('title');
        });

        // Idempotent backfill for existing rows (production already has seeded services).
        foreach (self::EN_TITLES as $title => $enTitle) {
            DB::table('services')
                ->where('title', $title)
                ->whereNull('en_title')
                ->update(['en_title' => $enTitle]);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('services', function (Blueprint $table) {
            $table->dropColumn('en_title');
        });
    }
};