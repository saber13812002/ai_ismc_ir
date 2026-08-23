<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('content_attachments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('content_id')->constrained('contents')->cascadeOnDelete();
            $table->string('file_path')->comment('مسیر فایل');
            $table->string('original_name')->comment('نام اصلی فایل');
            $table->string('mime_type', 100)->comment('نوع فایل');
            $table->unsignedBigInteger('file_size')->comment('حجم فایل (بایت)');
            $table->string('type', 20)->default('attachment')->comment('نوع: attachment یا document');
            $table->timestamps();

            $table->index('content_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('content_attachments');
    }
};
