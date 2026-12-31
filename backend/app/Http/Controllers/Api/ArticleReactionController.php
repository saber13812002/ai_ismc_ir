<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ArticleReaction;
use App\Models\Content;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ArticleReactionController extends Controller
{
    /**
     * Admin: Get reaction statistics for all articles
     */
    public function stats(Request $request): JsonResponse
    {
        $query = Content::query()
            ->published()
            ->withCount('reactions');

        // Search by title
        if ($search = $request->query('search')) {
            $query->where('title', 'like', "%{$search}%");
        }

        // Sort options
        $sortBy = $request->query('sort_by', 'reactions_count');
        $sortDir = $request->query('sort_dir', 'desc');

        if (in_array($sortBy, ['reactions_count', 'title', 'published_at'])) {
            $query->orderBy($sortBy, $sortDir === 'asc' ? 'asc' : 'desc');
        }

        $articles = $query->paginate($request->query('per_page', 20));

        // Get reaction breakdown per article
        $articleIds = $articles->pluck('id');
        $reactions = ArticleReaction::whereIn('content_id', $articleIds)
            ->selectRaw('content_id, type, COUNT(*) as count')
            ->groupBy('content_id', 'type')
            ->get()
            ->groupBy('content_id');

        // Overall stats
        $overallStats = ArticleReaction::selectRaw('type, COUNT(*) as count')
            ->groupBy('type')
            ->pluck('count', 'type');

        $totalReactions = $overallStats->sum();

        return response()->json([
            'data' => $articles->through(function ($article) use ($reactions) {
                $articleReactions = $reactions[$article->id] ?? collect();
                $breakdown = $articleReactions->pluck('count', 'type');

                return [
                    'id' => $article->id,
                    'title' => $article->title,
                    'slug' => $article->slug,
                    'published_at' => $article->published_at,
                    'reactions_count' => $article->reactions_count,
                    'breakdown' => [
                        'thoughtful' => $breakdown['thoughtful'] ?? 0,
                        'inspiring' => $breakdown['inspiring'] ?? 0,
                        'informative' => $breakdown['informative'] ?? 0,
                    ],
                ];
            }),
            'overall' => [
                'total' => $totalReactions,
                'thoughtful' => $overallStats['thoughtful'] ?? 0,
                'inspiring' => $overallStats['inspiring'] ?? 0,
                'informative' => $overallStats['informative'] ?? 0,
            ],
        ]);
    }
}