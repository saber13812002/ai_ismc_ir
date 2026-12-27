<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Add new columns (idempotent — skip existing)
        $newCols = [];
        if (!Schema::hasColumn('comments', 'parent_id')) $newCols['parent_id'] = true;
        if (!Schema::hasColumn('comments', 'user_id')) $newCols['user_id'] = true;
        if (!Schema::hasColumn('comments', 'is_editorial')) $newCols['is_editorial'] = true;
        if (!Schema::hasColumn('comments', 'likes_count')) $newCols['likes_count'] = true;
        if (!Schema::hasColumn('comments', 'dislikes_count')) $newCols['dislikes_count'] = true;
        if (!Schema::hasColumn('comments', 'status')) $newCols['status'] = true;
        if (!Schema::hasColumn('comments', 'ai_moderation_score')) $newCols['ai_moderation_score'] = true;
        if (!Schema::hasColumn('comments', 'ai_moderation_action')) $newCols['ai_moderation_action'] = true;
        if (!Schema::hasColumn('comments', 'ai_moderation_reason')) $newCols['ai_moderation_reason'] = true;
        if (!Schema::hasColumn('comments', 'edited_at')) $newCols['edited_at'] = true;
        if (!Schema::hasColumn('comments', 'edited_by')) $newCols['edited_by'] = true;

        if (!empty($newCols)) {
            Schema::table('comments', function (Blueprint $table) use ($newCols) {
                if (isset($newCols['parent_id'])) $table->foreignId('parent_id')->nullable()->constrained('comments')->nullOnDelete();
                if (isset($newCols['user_id'])) $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
                if (isset($newCols['is_editorial'])) $table->boolean('is_editorial')->default(false);
                if (isset($newCols['likes_count'])) $table->unsignedInteger('likes_count')->default(0);
                if (isset($newCols['dislikes_count'])) $table->unsignedInteger('dislikes_count')->default(0);
                if (isset($newCols['status'])) $table->enum('status', ['pending', 'approved', 'rejected'])->default('pending');
                if (isset($newCols['ai_moderation_score'])) $table->decimal('ai_moderation_score', 5, 2)->nullable();
                if (isset($newCols['ai_moderation_action'])) $table->enum('ai_moderation_action', ['auto_approve', 'flag_for_review', 'auto_reject'])->nullable();
                if (isset($newCols['ai_moderation_reason'])) $table->text('ai_moderation_reason')->nullable();
                if (isset($newCols['edited_at'])) $table->timestamp('edited_at')->nullable();
                if (isset($newCols['edited_by'])) $table->foreignId('edited_by')->nullable()->constrained('users')->nullOnDelete();
            });
        }

        // Migrate is_approved data to status (if status exists and is_approved exists)
        if (Schema::hasColumn('comments', 'status') && Schema::hasColumn('comments', 'is_approved')) {
            DB::table('comments')->update([
                'status' => DB::raw("CASE WHEN is_approved = 1 THEN 'approved' ELSE 'pending' END"),
            ]);
        }

        // Drop old is_approved column (if still exists)
        if (Schema::hasColumn('comments', 'is_approved')) {
            // Drop old index on is_approved first
            try { Schema::table('comments', function (Blueprint $table) { $table->dropIndex(['content_id', 'is_approved']); }); } catch (\Throwable $e) {}
            Schema::table('comments', function (Blueprint $table) { $table->dropColumn('is_approved'); });
        }

        // Update indexes (idempotent)
        try { Schema::table('comments', function (Blueprint $table) { $table->index(['content_id', 'status']); }); } catch (\Throwable $e) {}
        try { Schema::table('comments', function (Blueprint $table) { $table->index('parent_id'); }); } catch (\Throwable $e) {}
    }

    public function down(): void
    {
        Schema::table('comments', function (Blueprint $table) {
            try { $table->dropIndex(['content_id', 'status']); } catch (\Throwable $e) {}
            try { $table->dropIndex(['parent_id']); } catch (\Throwable $e) {}
        });

        Schema::table('comments', function (Blueprint $table) {
            $table->boolean('is_approved')->default(false);
            DB::table('comments')->update([
                'is_approved' => DB::raw("CASE WHEN status = 'approved' THEN 1 ELSE 0 END"),
            ]);
            try { $table->dropForeign(['parent_id']); } catch (\Throwable $e) {}
            try { $table->dropForeign(['user_id']); } catch (\Throwable $e) {}
            try { $table->dropForeign(['edited_by']); } catch (\Throwable $e) {}
            $table->dropColumn([
                'parent_id', 'user_id', 'is_editorial', 'likes_count', 'dislikes_count',
                'status', 'ai_moderation_score', 'ai_moderation_action', 'ai_moderation_reason',
                'edited_at', 'edited_by',
            ]);
        });
    }
};