<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Builder;

class Comment extends Model
{
    protected $fillable = [
        'content_id',
        'parent_id',
        'user_id',
        'name',
        'email',
        'body',
        'is_editorial',
        'likes_count',
        'dislikes_count',
        'status',
        'ai_moderation_score',
        'ai_moderation_action',
        'ai_moderation_reason',
        'ip_address',
        'edited_at',
        'edited_by',
    ];

    protected $casts = [
        'is_editorial' => 'boolean',
        'status' => 'string',
    ];

    // ==================== Relationships ====================

    public function content(): BelongsTo
    {
        return $this->belongsTo(Content::class);
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(Comment::class, 'parent_id');
    }

    public function replies(): HasMany
    {
        return $this->hasMany(Comment::class, 'parent_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function editor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'edited_by');
    }

    // ==================== Scopes ====================

    /**
     * فقط کامنت‌های تایید شده
     */
    public function scopeApproved(Builder $query): Builder
    {
        return $query->where('status', 'approved');
    }

    /**
     * فقط کامنت‌های در انتظار تایید
     */
    public function scopePending(Builder $query): Builder
    {
        return $query->where('status', 'pending');
    }

    /**
     * فقط کامنت‌های رد شده
     */
    public function scopeRejected(Builder $query): Builder
    {
        return $query->where('status', 'rejected');
    }

    /**
     * فقط کامنت‌های سطح بالا (بدون والد)
     */
    public function scopeTopLevel(Builder $query): Builder
    {
        return $query->whereNull('parent_id');
    }

    /**
     * فقط پاسخ‌های سرمقاله‌ای
     */
    public function scopeEditorial(Builder $query): Builder
    {
        return $query->where('is_editorial', true);
    }

    // ==================== Methods ====================

    /**
     * بارگذاری پاسخ‌ها به صورت سلسله‌مراتبی تا عمق مشخص
     */
    public function getThreadedReplies(int $maxDepth = 3): array
    {
        $threads = [];
        $this->load('replies.user', 'replies.editor');
        
        $currentLevel = $this->replies;
        $depth = 0;
        
        while (!$currentLevel->isEmpty() && $depth < $maxDepth) {
            foreach ($currentLevel as $reply) {
                $threads[] = $reply;
                $reply->load('replies');
            }
            
            $depth++;
            $nextLevel = collect();
            foreach ($threads as $thread) {
                if ($thread->relationLoaded('replies')) {
                    $nextLevel = $nextLevel->merge($thread->replies);
                }
            }
            $currentLevel = $nextLevel;
        }
        
        return $threads;
    }

    /**
     * بررسیWhether کامنت قابل ویرایش است
     */
    public function isEditable(): bool
    {
        return $this->edited_at === null;
    }

    /**
     * دریافت نام نمایشی (کاربر authenticated یا نام مهمان)
     */
    public function getDisplayName(): string
    {
        if ($this->user) {
            return $this->user->name;
        }
        return $this->name ?? 'ناشناس';
    }
}
