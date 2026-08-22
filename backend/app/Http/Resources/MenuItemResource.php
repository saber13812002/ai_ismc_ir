<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MenuItemResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'url' => $this->url,
            'type' => $this->type,
            'parent_id' => $this->parent_id,
            'location' => $this->location,
            'sort_order' => $this->sort_order,
            'is_active' => $this->is_active,
            'icon' => $this->icon,
            'children' => $this->whenLoaded('children', fn() => MenuItemResource::collection($this->children)),
        ];
    }
}
