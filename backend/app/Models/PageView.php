<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PageView extends Model
{
    protected $fillable = [
        'content_id', 'ip_address', 'user_agent',
        'referer', 'session_id', 'country', 'city',
    ];

    public function content(): BelongsTo
    {
        return $this->belongsTo(Content::class);
    }
}
