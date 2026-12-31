<?php

namespace App\Http\Resources;

use App\Models\CommentLike;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CommentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        // Check if the authenticated user has liked this comment
        $userLiked = false;
        if ($request->user()) {
            $userLiked = CommentLike::where('comment_id', $this->id)
                ->where('user_id', $request->user()->id)
                ->exists();
        }

        return [
            'id' => $this->id,
            'content_id' => $this->content_id,
            'parent_id' => $this->parent_id,
            'name' => $this->name,
            'email' => $this->email,
            'body' => $this->body,
            'status' => $this->status,
            'is_editorial' => $this->is_editorial,
            'likes_count' => $this->likes_count,
            'dislikes_count' => $this->dislikes_count,
            'user_liked' => $userLiked,
            'ai_moderation_score' => $this->ai_moderation_score,
            'ai_moderation_action' => $this->ai_moderation_action,
            'ai_moderation_reason' => $this->ai_moderation_reason,
            'edited_at' => $this->edited_at?->toIso8601String(),
            
            // Backward compatibility: is_approved as computed field
            'is_approved' => $this->status === 'approved',
            
            'ip_address' => $this->when($request->is('api/*') && $request->user()?->hasRole('مدیر'), $this->ip_address),
            
            'content' => $this->whenLoaded('content', function () {
                if (!$this->content) {
                    return null;
                }

                return [
                    'id' => $this->content->id,
                    'title' => $this->content->title,
                    'slug' => $this->content->slug,
                ];
            }),

            'user' => $this->whenLoaded('user', fn() => new UserResource($this->user)),
            'editor' => $this->whenLoaded('editor', fn() => new UserResource($this->editor)),
            
            'replies' => $this->whenLoaded('replies', fn() => CommentResource::collection($this->replies)),
            
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
