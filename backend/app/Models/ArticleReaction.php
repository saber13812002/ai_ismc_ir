<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ArticleReaction extends Model
{
    use HasFactory;

    protected $fillable = [
        'content_id',
        'type',
        'ip_address',
    ];

    public function content(): BelongsTo
    {
        return $this->belongsTo(Content::class);
    }
}
