<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ContentSuggestion extends Model
{
    protected $fillable = [
        'content_id',
        'type',
        'suggested_id',
        'suggested_type',
        'confidence',
        'status',
    ];

    protected $casts = [
        'confidence' => 'float',
    ];

    public function content(): BelongsTo
    {
        return $this->belongsTo(Content::class);
    }

    public function scopePending($query)
    {
        return $query->where('status', 'pending');
    }

    public function scopeApproved($query)
    {
        return $query->where('status', 'approved');
    }

    public function scopeRejected($query)
    {
        return $query->where('status', 'rejected');
    }

    public function getSuggestedContent(): ?Content
    {
        if ($this->suggested_type === 'content') {
            return Content::find($this->suggested_id);
        }
        return null;
    }

    public function getSuggestedTag(): ?Tag
    {
        if ($this->suggested_type === 'tag') {
            return Tag::find($this->suggested_id);
        }
        return null;
    }
}