<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('contents', function (Blueprint $table) {
            // چهار «تیک» باکس نبض امروز: هر کدام یک timestamp است.
            // هر بار که ادمین تیک را می‌زند و ذخیره می‌کند، مقدار now() ثبت می‌شود؛
            // برای نمایش در هر تب، پستی با بزرگترین timestamp نمایش داده می‌شود.
            $table->timestamp('short_read_at')->nullable()->after('published_at');
            $table->timestamp('deep_read_at')->nullable()->after('short_read_at');
            $table->timestamp('audio_at')->nullable()->after('deep_read_at');
            $table->timestamp('featured_at')->nullable()->after('audio_at');

            $table->index('short_read_at');
            $table->index('deep_read_at');
            $table->index('audio_at');
            $table->index('featured_at');
        });
    }

    public function down(): void
    {
        Schema::table('contents', function (Blueprint $table) {
            $table->dropIndex(['short_read_at']);
            $table->dropIndex(['deep_read_at']);
            $table->dropIndex(['audio_at']);
            $table->dropIndex(['featured_at']);
            $table->dropColumn([
                'short_read_at',
                'deep_read_at',
                'audio_at',
                'featured_at',
            ]);
        });
    }
};
