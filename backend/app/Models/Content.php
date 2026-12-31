<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Content extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'title',
        'slug',
        'body',
        'excerpt',
        'cover_image',
        'status',
        'type',
        'author_id',
        'category_id',
        'rejection_reason',
        'published_at',
        'short_read_at',
        'deep_read_at',
        'audio_at',
        'featured_at',
        'meta_title',
        'meta_description',
        'canonical_url',
        'og_image',
        'schema_markup',
        'views_count',
        'reading_time',
        'audio_file_path',
        'has_audio',
    ];

    /**
     * فیلدهای «نبض امروز» — هر کدام timestamp انتخاب توسط ادمین
     *
     * @var array<int, array{tab: string, label: string}>
     */
    public const PULSE_FIELDS = [
        'short_read_at' => ['tab' => 'short', 'label' => 'کوتاه‌خوان'],
        'deep_read_at' => ['tab' => 'deep', 'label' => 'روایت عمیق'],
        'audio_at' => ['tab' => 'audio', 'label' => 'شنیدنی'],
        'featured_at' => ['tab' => 'featured', 'label' => 'پیشنهاد روز'],
    ];

    protected function casts(): array
    {
        return [
            'published_at' => 'datetime',
            'short_read_at' => 'datetime',
            'deep_read_at' => 'datetime',
            'audio_at' => 'datetime',
            'featured_at' => 'datetime',
            'schema_markup' => 'array',
            'deleted_at' => 'datetime',
        ];
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function tags(): BelongsToMany
    {
        return $this->belongsToMany(Tag::class);
    }

    public function versions(): HasMany
    {
        return $this->hasMany(ContentVersion::class);
    }

    public function pageViews(): HasMany
    {
        return $this->hasMany(PageView::class);
    }

    public function comments(): HasMany
    {
        return $this->hasMany(Comment::class);
    }

    public function attachments(): HasMany
    {
        return $this->hasMany(ContentAttachment::class);
    }

    public function reactions(): HasMany
    {
        return $this->hasMany(ArticleReaction::class);
    }

    /**
     * Get the services associated with this content.
     */
    public function services(): BelongsToMany
    {
        return $this->belongsToMany(Service::class, 'service_content_links')
            ->withPivot(['sort_order', 'relation_type'])
            ->orderByPivot('sort_order');
    }

    /**
     * Get the service links for this content.
     */
    public function serviceLinks(): HasMany
    {
        return $this->hasMany(ServiceContentLink::class);
    }

    /**
     * فقط محتواهای منتشر شده
     */
    public function scopePublished($query)
    {
        return $query->where('status', 'منتشر شده');
    }

    /**
     * اسکوپ برای محتوای حذف‌شده (بازیافت)
     */
    public function scopeTrashed($query)
    {
        return $query->onlyTrashed();
    }

    /**
     * بازیابی محتوا از سطل بازیافت
     */
    public function restoreContent(): void
    {
        $this->restore();
    }

    /**
     * Check if content has an audio file uploaded
     */
    public function hasAudioFile(): bool
    {
        return !is_null($this->audio_file_path);
    }

    /**
     * Set a pulse field with mutual exclusivity rules.
     * - short_read_at and deep_read_at are mutually exclusive
     * - audio_at can be set independently
     * - featured_at clears any existing featured for the same day
     */
    public function setPulseField(string $field, ?bool $enabled): void
    {
        if (!array_key_exists($field, self::PULSE_FIELDS)) {
            return;
        }

        if ($enabled) {
            // Mutual exclusivity: short_read and deep_read cannot both be set
            if ($field === 'short_read_at') {
                $this->deep_read_at = null;
            } elseif ($field === 'deep_read_at') {
                $this->short_read_at = null;
            }

            $this->$field = now();
        } else {
            $this->$field = null;
        }
    }

    /**
     * Validate that pulse fields maintain mutual exclusivity rules
     */
    public function validatePulseFields(): bool
    {
        // short_read_at and deep_read_at cannot both be set
        if ($this->short_read_at && $this->deep_read_at) {
            return false;
        }
        return true;
    }

    /**
     * محاسبه زمان مطالعه بر اساس تعداد کلمات
     */
    public static function calculateReadingTime(string $body): string
    {
        $wordCount = str_word_count(strip_tags($body));
        $minutes = max(1, (int) ceil($wordCount / 200));

        return "{$minutes} دقیقه";
    }
}
