<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ServiceResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'en_title' => $this->en_title,
            'slug' => $this->slug,
            'description' => $this->description,
            'details' => $this->details,
            'icon' => $this->icon,
            'category' => $this->category,
            'filter' => $this->filter,
            'uses' => $this->uses,
            'link' => $this->link,
            'is_active' => $this->is_active,
            'is_published' => $this->is_published,
            'published_at' => $this->published_at?->toIso8601String(),
            'access_mode' => $this->access_mode,
            'sort_order' => $this->sort_order,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}