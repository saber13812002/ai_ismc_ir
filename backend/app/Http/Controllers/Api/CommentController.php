<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CommentResource;
use App\Models\Comment;
use App\Models\Content;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CommentController extends Controller
{
    /**
     * کامنت‌های یک محتوا (برای پنل ادمین — همه包括 غیرتایید شده)
     */
    public function index(Request $request): JsonResponse
    {
        $query = Comment::with('content:id,title,slug')
            ->orderByDesc('created_at');

        if ($status = $request->get('status')) {
            $query->where('is_approved', $status === 'approved');
        }

        if ($contentId = $request->get('content_id')) {
            $query->where('content_id', $contentId);
        }

        if ($search = $request->get('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('body', 'like', "%{$search}%");
            });
        }

        $perPage = min((int) $request->get('per_page', 20), 50);
        $comments = $query->paginate($perPage);

        return response()->json([
            'data' => CommentResource::collection($comments),
            'meta' => [
                'current_page' => $comments->currentPage(),
                'last_page' => $comments->lastPage(),
                'per_page' => $comments->perPage(),
                'total' => $comments->total(),
                'pending_count' => Comment::pending()->count(),
                'approved_count' => Comment::approved()->count(),
            ],
        ]);
    }

    /**
     * تایید یک کامنت
     */
    public function approve(int $id): JsonResponse
    {
        $comment = Comment::findOrFail($id);
        $comment->update(['is_approved' => true]);

        return response()->json([
            'message' => 'کامنت تایید شد.',
        ]);
    }

    /**
     * رد یک کامنت (حذف)
     */
    public function reject(int $id): JsonResponse
    {
        $comment = Comment::findOrFail($id);
        $comment->delete();

        return response()->json([
            'message' => 'کامنت حذف شد.',
        ]);
    }

    /**
     * تایید همه کامنت‌های در انتظار
     */
    public function approveAll(): JsonResponse
    {
        $count = Comment::pending()->update(['is_approved' => true]);

        return response()->json([
            'message' => "{$count} کامنت تایید شد.",
            'count' => $count,
        ]);
    }

    /**
     * حذف همه کامنت‌های در انتظار
     */
    public function rejectAll(): JsonResponse
    {
        $count = Comment::pending()->delete();

        return response()->json([
            'message' => "{$count} کامنت حذف شد.",
            'count' => $count,
        ]);
    }

    /**
     * آمار کامنت‌ها
     */
    public function stats(): JsonResponse
    {
        return response()->json([
            'total' => Comment::count(),
            'approved' => Comment::approved()->count(),
            'pending' => Comment::pending()->count(),
            'today' => Comment::whereDate('created_at', today())->count(),
        ]);
    }
}
