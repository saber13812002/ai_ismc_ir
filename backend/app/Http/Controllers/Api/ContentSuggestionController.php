<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ContentSuggestion;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ContentSuggestionController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = ContentSuggestion::with(['content:id,title,slug', 'content.category:id,name,slug', 'content.tags:id,name,slug'])
            ->with('content.author:id,name,avatar');

        if ($type = $request->get('type')) {
            $query->where('type', $type);
        }

        if ($status = $request->get('status')) {
            $query->where('status', $status);
        } else {
            // Default to pending suggestions
            $query->where('status', 'pending');
        }

        $perPage = min((int) $request->get('per_page', 20), 100);
        $suggestions = $query->orderByDesc('created_at')->paginate($perPage);

        $data = collect($suggestions->items())->map(function (ContentSuggestion $s) {
            $suggestedData = null;

            if ($s->suggested_type === 'content') {
                $related = $s->getSuggestedContent();
                if ($related) {
                    $suggestedData = [
                        'id' => $related->id,
                        'title' => $related->title,
                        'slug' => $related->slug,
                        'cover_image' => $related->cover_image,
                        'category' => $related->category ? [
                            'id' => $related->category->id,
                            'name' => $related->category->name,
                            'slug' => $related->category->slug,
                        ] : null,
                    ];
                }
            } elseif ($s->suggested_type === 'tag') {
                $tag = $s->getSuggestedTag();
                if ($tag) {
                    $suggestedData = [
                        'id' => $tag->id,
                        'name' => $tag->name,
                        'slug' => $tag->slug,
                    ];
                }
            }

            return [
                'id' => $s->id,
                'content' => $s->content ? [
                    'id' => $s->content->id,
                    'title' => $s->content->title,
                    'slug' => $s->content->slug,
                    'category' => $s->content->category ? [
                        'id' => $s->content->category->id,
                        'name' => $s->content->category->name,
                    ] : null,
                ] : null,
                'type' => $s->type,
                'suggested_type' => $s->suggested_type,
                'suggested' => $suggestedData,
                'confidence' => $s->confidence,
                'status' => $s->status,
                'created_at' => $s->created_at,
            ];
        });

        return response()->json([
            'data' => $data,
            'meta' => [
                'current_page' => $suggestions->currentPage(),
                'per_page' => $suggestions->perPage(),
                'total' => $suggestions->total(),
                'last_page' => $suggestions->lastPage(),
            ],
        ]);
    }

    public function approve(int $id): JsonResponse
    {
        $suggestion = ContentSuggestion::findOrFail($id);
        $suggestion->update(['status' => 'approved']);

        // If it's a related article suggestion and approved, we might want to update
        // the content's related articles relationship. For now, just mark as approved.

        return response()->json(['message' => 'Suggestion approved.', 'data' => $suggestion]);
    }

    public function reject(int $id): JsonResponse
    {
        $suggestion = ContentSuggestion::findOrFail($id);
        $suggestion->update(['status' => 'rejected']);

        return response()->json(['message' => 'Suggestion rejected.', 'data' => $suggestion]);
    }

    public function destroy(int $id): JsonResponse
    {
        $suggestion = ContentSuggestion::findOrFail($id);
        $suggestion->delete();

        return response()->json(['message' => 'Suggestion deleted.']);
    }
}