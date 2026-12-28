<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CommentResource;
use App\Models\Comment;
use App\Models\Content;
use App\Services\AiModerationService;
use App\Services\AuthTraceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicCommentController extends Controller
{
    protected AiModerationService $moderationService;

    public function __construct(AiModerationService $moderationService)
    {
        $this->moderationService = $moderationService;
    }

    /**
     * کامنت‌های تایید شده یک محتوا (عمومی) - با ساختار سلسله‌مراتبی
     */
    public function index(Request $request, string $slug): JsonResponse
    {
        $content = Content::published()
            ->where('type', '!=', 'صفحه')
            ->where('slug', $slug)
            ->first();

        if (!$content) {
            return response()->json(['message' => 'محتوا یافت نشد.'], 404);
        }

        // Base query: only approved top-level comments with approved replies
        $comments = Comment::topLevel()
            ->where('content_id', $content->id)
            ->where('status', 'approved')
            ->with(['replies' => fn($q) => $q->where('status', 'approved')->with(['user', 'editor']), 'user', 'editor'])
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'data' => $comments,
            'count' => $comments->count(),
        ]);
    }

        // Base query: only approved top-level comments
        $query = Comment::topLevel()
            ->where('content_id', $content->id)
            ->where('status', 'approved');

        // If authenticated, also include user's own pending comments (scoped properly)
        $user = $request->user('sanctum');
        if ($user) {
            $query->orWhere(function ($q) use ($content, $user) {
                $q->where('content_id', $content->id)
                  ->where('user_id', $user->id)
                  ->where('status', 'pending')
                  ->whereNull('parent_id');
            });
        }

        $comments = $query
            ->with(['replies.user', 'replies.editor', 'user', 'editor'])
            ->orderByDesc('created_at')
            ->get();

        // Add is_owner flag for each comment
        $commentsData = $comments->map(function ($comment) use ($user) {
            $data = $comment->toArray();
            $data['is_owner'] = $user && $comment->user_id === $user->id && $comment->status === 'pending';
            $data['can_edit'] = $data['is_owner'];
            $data['can_delete'] = $data['is_owner'];
            return $data;
        });

        $response = response()->json([
            'data' => $commentsData,
            'count' => $comments->count(),
        ]);

        // Set no-cache for authenticated requests
        if ($user) {
            $response->headers->set('Cache-Control', 'no-store, private');
        }

        return $response;
    }

    /**
     * ارسال کامنت جدید یا پاسخ به کامنت موجود (نیازمند احراز هویت)
     */
    public function store(Request $request, string $slug): JsonResponse
    {
        $traceId = AuthTraceService::newTraceId();
        $commentLength = strlen($request->input('body', ''));

        if (! $request->user()) {
            AuthTraceService::log('comment_store_attempt', [
                'trace_id' => $traceId,
                'status' => '401',
                'slug' => $slug,
                'comment_length' => $commentLength,
            ]);
            return response()->json([
                'message' => 'برای ثبت دیدگاه باید وارد شوید',
            ], 401);
        }

        AuthTraceService::log('comment_store_attempt', [
            'trace_id' => $traceId,
            'status' => 'auth_ok',
            'slug' => $slug,
            'comment_length' => $commentLength,
            'user_id' => $request->user()->id,
        ]);

        $content = Content::published()
            ->where('type', '!=', 'صفحه')
            ->where('slug', $slug)
            ->first();

        if (!$content) {
            return response()->json(['message' => 'محتوا یافت نشد.'], 404);
        }

        $data = $request->validate([
            'name' => 'nullable|string|max:100',
            'email' => 'nullable|email|max:150',
            'body' => 'required|string|max:2000',
            'parent_id' => 'nullable|exists:comments,id',
        ], [
            'name.required' => 'نام الزامی است.',
            'name.max' => 'نام نباید بیش از ۱۰۰ کاراکتر باشد.',
            'email.email' => 'ایمیل معتبر نیست.',
            'body.required' => 'متن کامنت الزامی است.',
            'body.max' => 'متن کامنت نباید بیش از ۲۰۰۰ کاراکتر باشد.',
            'parent_id.exists' => 'کامنت والد یافت نشد.',
        ]);

        // Validate parent_id if provided - must belong to same content
        $parentId = $data['parent_id'] ?? null;
        if ($parentId) {
            $parentComment = Comment::find($parentId);
            if (!$parentComment || $parentComment->content_id !== $content->id) {
                return response()->json([
                    'message' => 'کامنت والد معتبر نیست.',
                ], 422);
            }
        }

        $user = $request->user();

        $comment = Comment::create([
            'content_id' => $content->id,
            'parent_id' => $parentId,
            'user_id' => $user->id,
            'name' => $data['name'] ?? $user->name,
            'email' => $data['email'] ?? $user->email,
            'body' => $data['body'],
            'ip_address' => $request->ip(),
            'status' => 'pending',
        ]);

        // Apply AI moderation
        $moderationResult = $this->moderationService->moderate($comment, $content);
        $comment = $this->moderationService->applyModerationAction($comment, $moderationResult);

        return response()->json([
            'message' => 'کامنت شما ثبت شد و پس از تایید مدیر نمایش داده خواهد شد.',
            'data' => new CommentResource($comment),
        ], 201);
    }

    /**
    public function update(Request $request, string $slug, int $commentId): JsonResponse
    {
        $content = Content::where('slug', $slug)->firstOrFail();
        $comment = Comment::where('content_id', $content->id)->where('id', $commentId)->firstOrFail();

        if ($comment->user_id !== $request->user()->id) {
            return response()->json(['message' => 'شما اجازه ویرایش این کامنت را ندارید.'], 403);
        }

        if ($comment->status !== 'pending') {
            return response()->json(['message' => 'پس از بررسی مدیر، امکان ویرایش وجود ندارد.'], 422);
        }

        $validated = $request->validate([
            'body' => 'required|string|min:2|max:2000',
        ]);

        $comment->update(['body' => $validated['body']]);

        return response()->json([
            'message' => 'کامنت با موفقیت ویرایش شد.',
            'comment' => new CommentResource($comment->fresh()),
        ]);
    }

    public function destroy(Request $request, string $slug, int $commentId): JsonResponse
    {
        $content = Content::where('slug', $slug)->firstOrFail();
        $comment = Comment::where('content_id', $content->id)->where('id', $commentId)->firstOrFail();

        if ($comment->user_id !== $request->user()->id) {
            return response()->json(['message' => 'شما اجازه حذف این کامنت را ندارید.'], 403);
        }

        if ($comment->status !== 'pending') {
            return response()->json(['message' => 'پس از بررسی مدیر، امکان حذف وجود ندارد.'], 422);
        }

        $comment->delete();

        return response()->json(['message' => 'کامنت با موفقیت حذف شد.']);
    }

    public function like(Request $request, string $slug, int $commentId): JsonResponse
    {
        $content = Content::published()
            ->where('type', '!=', 'صفحه')
            ->where('slug', $slug)
            ->first();

        if (!$content) {
            return response()->json(['message' => 'محتوا یافت نشد.'], 404);
        }

        $comment = Comment::where('content_id', $content->id)->find($commentId);

        if (!$comment) {
            return response()->json(['message' => 'کامنت یافت نشد.'], 404);
        }

        // Simple toggle via IP check (for now just increment)
        // TODO: Implement IP-based toggle to prevent multiple likes from same IP
        $comment->increment('likes_count');

        return response()->json([
            'message' => 'کامنت لایک شد.',
            'likes_count' => $comment->likes_count,
        ]);
    }
}
