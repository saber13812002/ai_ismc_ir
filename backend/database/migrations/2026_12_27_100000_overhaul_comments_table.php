<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Add new columns first
        Schema::table('comments', function (Blueprint $table) {
            $table->foreignId('parent_id')->nullable()->constrained('comments')->nullOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->boolean('is_editorial')->default(false);
            $table->unsignedInteger('likes_count')->default(0);
            $table->unsignedInteger('dislikes_count')->default(0);
            $table->enum('status', ['pending', 'approved', 'rejected'])->default('pending');
            $table->decimal('ai_moderation_score', 5, 2)->nullable();
            $table->enum('ai_moderation_action', ['auto_approve', 'flag_for_review', 'auto_reject'])->nullable();
            $table->text('ai_moderation_reason')->nullable();
            $table->timestamp('edited_at')->nullable();
            $table->foreignId('edited_by')->nullable()->constrained('users')->nullOnDelete();
        });

        // Now migrate is_approved data to status
        DB::table('comments')->update([
            'status' => DB::raw("CASE WHEN is_approved = 1 THEN 'approved' ELSE 'pending' END"),
        ]);

        // Drop old index on is_approved before dropping the column (required for SQLite)
        Schema::table('comments', function (Blueprint $table) {
            $table->dropIndex(['content_id', 'is_approved']);
        });

        // Drop old is_approved column
        Schema::table('comments', function (Blueprint $table) {
            $table->dropColumn('is_approved');
        });

        // Update indexes
        Schema::table('comments', function (Blueprint $table) {
            $table->index(['content_id', 'status']);
            $table->index('parent_id');
        });
    }

    public function down(): void
    {
        Schema::table('comments', function (Blueprint $table) {
            $table->dropIndex(['content_id', 'status']);
            $table->dropIndex(['parent_id']);
        });

        Schema::table('comments', function (Blueprint $table) {
            // Restore is_approved column
            $table->boolean('is_approved')->default(false);

            // Migrate status back to is_approved
            DB::table('comments')->update([
                'is_approved' => DB::raw("CASE WHEN status = 'approved' THEN 1 ELSE 0 END"),
            ]);

            // Drop new columns
            $table->dropForeign(['parent_id']);
            $table->dropForeign(['user_id']);
            $table->dropForeign(['edited_by']);
            $table->dropColumn([
                'parent_id',
                'user_id',
                'is_editorial',
                'likes_count',
                'dislikes_count',
                'status',
                'ai_moderation_score',
                'ai_moderation_action',
                'ai_moderation_reason',
                'edited_at',
                'edited_by',
            ]);
        });
    }
};