<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('security_settings', function (Blueprint $table) {
            $table->integer('ip_block_max_attempts')->default(5)->comment('حداکثر شکست قبل از بان');
            $table->integer('ip_block_duration')->default(30)->comment('مدت بان (دقیقه)');
        });
    }

    public function down(): void
    {
        Schema::table('security_settings', function (Blueprint $table) {
            $table->dropColumn(['ip_block_max_attempts', 'ip_block_duration']);
        });
    }
};
