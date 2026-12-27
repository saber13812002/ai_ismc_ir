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
        Schema::create('ai_providers', function (Blueprint $table) {
            $table->id();
            $table->string('name'); // e.g., "OpenAI", "Anthropic", "Local LLM"
            $table->string('base_url'); // e.g., "https://api.openai.com/v1"
            $table->string('endpoint'); // e.g., "/chat/completions"
            $table->string('api_key')->nullable(); // encrypted
            $table->string('auth_method')->default('bearer'); // 'bearer' or 'header'
            $table->string('auth_header_name')->nullable(); // for custom header auth
            $table->string('default_model')->nullable(); // selected model
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('ai_providers');
    }
};