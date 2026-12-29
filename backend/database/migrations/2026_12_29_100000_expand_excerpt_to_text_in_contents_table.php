<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     * 
     * Expands the excerpt column from varchar(255) to TEXT to support up to 500 characters
     * as required by the FormRequest validation rules. This ensures Single Source of Truth
     * between database schema and validation layer.
     */
    public function up(): void
    {
        Schema::table('contents', function (Blueprint $table) {
            // Change excerpt from string (varchar 255) to text to support 500+ characters
            $table->text('excerpt')->nullable()->change();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('contents', function (Blueprint $table) {
            // Revert back to varchar(255)
            $table->string('excerpt', 255)->nullable()->change();
        });
    }
};