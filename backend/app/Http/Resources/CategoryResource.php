<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CategoryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'parent_id' => $this->parent_id,
            'description' => $this->description,
            'image' => $this->image,
            'is_active' => $this->is_active,
            'parent' => $this->whenLoaded('parent', fn() => new CategoryResource($this->parent)),
            'children' => $this->whenLoaded('children', fn() => CategoryResource::collection($this->children)),
            'contents_count' => $this->when(isset($this->contents_count), $this->contents_count),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
