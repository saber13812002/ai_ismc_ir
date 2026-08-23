<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('comments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('content_id')->constrained('contents')->cascadeOnDelete();
            $table->string('name', 100)->comment('نام نویسنده کامنت');
            $table->string('email', 150)->nullable()->comment('ایمیل نویسنده');
            $table->text('body')->comment('متن کامنت');
            $table->boolean('is_approved')->default(false)->comment('آیا تایید شده');
            $table->ipAddress('ip_address')->nullable()->comment('آدرس IP');
            $table->timestamps();

            $table->index(['content_id', 'is_approved']);
            $table->index('created_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('comments');
    }
};
