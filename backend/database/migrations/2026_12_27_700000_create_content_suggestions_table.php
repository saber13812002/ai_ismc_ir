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
        if (Schema::hasTable('content_suggestions')) {
            return; // already exists from a prior partial run
        }
        Schema::create('content_suggestions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('content_id')->constrained('contents')->cascadeOnDelete();
            $table->string('type'); // 'related_article' or 'suggested_tag'
            $table->unsignedBigInteger('suggested_id'); // content_id or tag_id
            $table->string('suggested_type'); // 'content' or 'tag'
            $table->decimal('confidence', 5, 2)->nullable(); // 0-100
            $table->enum('status', ['pending', 'approved', 'rejected'])->default('pending');
            $table->timestamps();

            $table->unique(['content_id', 'type', 'suggested_id', 'suggested_type']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('content_suggestions');
    }
};