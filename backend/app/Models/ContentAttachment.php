<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ContentAttachment extends Model
{
    protected $fillable = [
        'content_id',
        'file_path',
        'original_name',
        'mime_type',
        'file_size',
        'type',
    ];

    protected $casts = [
        'file_size' => 'integer',
    ];

    public function content(): BelongsTo
    {
        return $this->belongsTo(Content::class);
    }

    /**
     * آدرس کامل فایل
     */
    public function getUrlAttribute(): string
    {
        return '/storage/' . $this->file_path;
    }

    /**
     * حجم فایل به صورت خوانا
     */
    public function getHumanSizeAttribute(): string
    {
        $bytes = $this->file_size;
        $units = ['B', 'KB', 'MB', 'GB'];
        $i = 0;
        while ($bytes >= 1024 && $i < count($units) - 1) {
            $bytes /= 1024;
            $i++;
        }
        return round($bytes, 1) . ' ' . $units[$i];
    }

    /**
     * آیا فایل تصویر است؟
     */
    public function isImage(): bool
    {
        return str_starts_with($this->mime_type, 'image/');
    }

    /**
     * آیا فایل PDF است؟
     */
    public function isPdf(): bool
    {
        return $this->mime_type === 'application/pdf';
    }
}
