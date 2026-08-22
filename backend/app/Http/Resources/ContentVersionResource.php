<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ContentVersionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'version_number' => $this->version_number,
            'title' => $this->title,
            'body' => $this->body,
            'change_note' => $this->change_note,
            'editor' => $this->whenLoaded('editor', fn() => new UserResource($this->editor)),
            'created_at' => $this->created_at,
        ];
    }
}
