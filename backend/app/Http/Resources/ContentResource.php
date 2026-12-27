<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ContentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'slug' => $this->slug,
            'body' => $this->body,
            'excerpt' => $this->excerpt,
            'cover_image' => $this->cover_image,
            'status' => $this->status,
            'type' => $this->type,
            'rejection_reason' => $this->rejection_reason,
            'published_at' => $this->published_at,
            // timestamp تیک‌های باکس «نبض امروز»
            'short_read_at' => $this->short_read_at,
            'deep_read_at' => $this->deep_read_at,
            'audio_at' => $this->audio_at,
            'featured_at' => $this->featured_at,
            'audio_file_path' => $this->audio_file_path,
            'has_audio' => $this->has_audio,
            'meta_title' => $this->meta_title,
            'meta_description' => $this->meta_description,
            'canonical_url' => $this->canonical_url,
            'og_image' => $this->og_image,
            'schema_markup' => $this->schema_markup,
            'views_count' => $this->views_count,
            'reading_time' => $this->reading_time,
            'reactions' => [
                'thoughtful' => $this->reactions()->where('type', 'thoughtful')->count(),
                'inspiring' => $this->reactions()->where('type', 'inspiring')->count(),
                'informative' => $this->reactions()->where('type', 'informative')->count(),
            ],
            'author' => $this->whenLoaded('author', fn() => new UserResource($this->author)),
            'category' => $this->whenLoaded('category', fn() => new CategoryResource($this->category)),
            'tags' => $this->whenLoaded('tags', fn() => TagResource::collection($this->tags)),
            'attachments' => $this->whenLoaded('attachments', fn() => ContentAttachmentResource::collection($this->attachments)),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
