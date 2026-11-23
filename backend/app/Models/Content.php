<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Content extends Model
{
    use HasFactory;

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
     * فقط محتواهای منتشر شده
     */
    public function scopePublished($query)
    {
        return $query->where('status', 'منتشر شده');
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
