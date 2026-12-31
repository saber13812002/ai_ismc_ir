<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * Creates a many-to-many pivot table for linking services to contents (articles/news).
     * This allows services to be associated with related articles, news, and other content types.
     */
    public function up(): void
    {
        Schema::create('service_content_links', function (Blueprint $table) {
            $table->id();
            $table->foreignId('service_id')->constrained()->onDelete('cascade');
            $table->foreignId('content_id')->constrained()->onDelete('cascade');
            $table->integer('sort_order')->default(0);
            $table->string('relation_type', 50)->default('related')->comment('Type of relation: related, tutorial, documentation, etc.');
            $table->timestamps();

            // Ensure a service-content pair can only exist once
            $table->unique(['service_id', 'content_id']);
            
            // Index for efficient querying
            $table->index(['service_id', 'sort_order']);
            $table->index(['content_id', 'sort_order']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('service_content_links');
    }
};