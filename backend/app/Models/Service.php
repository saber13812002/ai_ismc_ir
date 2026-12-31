<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Service extends Model
{
    use HasFactory;

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'title',
        'en_title',
        'slug',
        'description',
        'details',
        'icon',
        'category',
        'filter',
        'uses',
        'link',
        'is_active',
        'sort_order',
        'is_published',
        'published_at',
        'access_mode',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected function casts(): array
    {
        return [
            'uses' => 'array',
            'is_active' => 'boolean',
            'is_published' => 'boolean',
            'published_at' => 'datetime',
        ];
    }

    /**
     * Scope a query to only include active services.
     */
    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    /**
     * Scope a query to only include published services (public visibility).
     */
    public function scopePublished(Builder $query): Builder
    {
        return $query->where('is_published', true);
    }

    /**
     * Scope a query to order services by sort_order.
     */
    public function scopeOrdered(Builder $query): Builder
    {
        return $query->orderBy('sort_order');
    }

    /**
     * Get the contents associated with the service.
     */
    public function contents(): BelongsToMany
    {
        return $this->belongsToMany(Content::class, 'service_content_links')
            ->withPivot(['sort_order', 'relation_type'])
            ->orderByPivot('sort_order');
    }

    /**
     * Get the content links for the service.
     */
    public function contentLinks(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(ServiceContentLink::class);
    }
}