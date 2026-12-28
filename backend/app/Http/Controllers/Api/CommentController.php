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
     * کامنت‌های یک محتوا (برای پنل ادمین — همه شامل غیرتایید شده)
     */
    public function index(Request $request): JsonResponse
    {
        $query = Comment::with('content:id,title,slug', 'user', 'editor')
            ->orderByDesc('created_at');

        if ($status = $request->get('status')) {
            $query->where('status', $status);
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
        $comment->update(['status' => 'approved']);

        return response()->json([
            'message' => 'کامنت تایید شد.',
        ]);
    }

    /**
     * رد یک کامنت (به جای حذف، status را rejected می‌کند)
     */
    public function reject(int $id): JsonResponse
    {
        $comment = Comment::findOrFail($id);
        $comment->update(['status' => 'rejected']);

        return response()->json([
            'message' => 'کامنت رد شد.',
        ]);
    }

    /**
     * حذف کامل یک کامنت از دیتابیس (Hard Delete)
     */
    public function destroy(int $id): JsonResponse
    {
        $comment = Comment::findOrFail($id);
        $comment->delete();

        return response()->json(['message' => 'کامنت با موفقیت حذف شد.']);
    }

    /**
     * ایجاد پاسخ سرمقاله‌ای به یک کامنت
     */
    public function createEditorial(Request $request, int $id): JsonResponse
    {
        $comment = Comment::findOrFail($id);
        
        $data = $request->validate([
            'body' => 'required|string|max:2000',
        ], [
            'body.required' => 'متن پاسخ الزامی است.',
            'body.max' => 'متن پاسخ نباید بیش از ۲۰۰۰ کاراکتر باشد.',
        ]);

        $user = $request->user();

        $editorialReply = Comment::create([
            'content_id' => $comment->content_id,
            'parent_id' => $id,
            'user_id' => $user->id,
            'name' => $user->name,
            'body' => $data['body'],
            'is_editorial' => true,
            'status' => 'approved',
        ]);

        return response()->json([
            'message' => 'پاسخ سرمقاله‌ای ایجاد شد.',
            'data' => new CommentResource($editorialReply->load('user', 'editor')),
        ], 201);
    }

    /**
     * ویرایش یک کامنت
     */
    public function edit(Request $request, int $id): JsonResponse
    {
        $comment = Comment::findOrFail($id);
        
        $data = $request->validate([
            'body' => 'required|string|max:2000',
        ], [
            'body.required' => 'متن کامنت الزامی است.',
            'body.max' => 'متن کامنت نباید بیش از ۲۰۰۰ کاراکتر باشد.',
        ]);

        $user = $request->user();

        $comment->update([
            'body' => $data['body'],
            'edited_at' => now(),
            'edited_by' => $user->id,
        ]);

        return response()->json([
            'message' => 'کامنت ویرایش شد.',
            'data' => new CommentResource($comment->load('user', 'editor')),
        ]);
    }

    /**
     * تایید همه کامنت‌های در انتظار
     */
    public function approveAll(): JsonResponse
    {
        $count = Comment::pending()->update(['status' => 'approved']);

        return response()->json([
            'message' => "{$count} کامنت تایید شد.",
            'count' => $count,
        ]);
    }

    /**
     * رد همه کامنت‌های در انتظار
     */
    public function rejectAll(): JsonResponse
    {
        $count = Comment::pending()->update(['status' => 'rejected']);

        return response()->json([
            'message' => "{$count} کامنت رد شد.",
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
            'rejected' => Comment::rejected()->count(),
            'today' => Comment::whereDate('created_at', today())->count(),
        ]);
    }
}
