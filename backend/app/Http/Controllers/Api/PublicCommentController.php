<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CommentResource;
use App\Models\Comment;
use App\Models\CommentLike;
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
        // (recursively nested at every depth — replies of replies included)
        $comments = Comment::topLevel()
            ->where('content_id', $content->id)
            ->where('status', 'approved')
            ->with(['user', 'editor'])
            ->orderByDesc('created_at')
            ->get();

        $this->loadApprovedReplyTree($comments);

        return response()->json([
            'data' => $comments,
            'count' => $comments->count(),
        ]);
    }

    /**
     * بارگذاری سلسله‌مراتبی پاسخ‌های تاییدشده با عمق نامحدود
     *
     * مشکل قبلی: eager load یک‌سطحی فقط پاسخ‌های مستقیم را بارگذاری می‌کرد و
     * پاسخ‌های تودرتو (reply به پاسخ) هرگز در پاسخ API ظاهر نمی‌شدند.
     * این متد به‌صورت بازگشتی همه‌ی پاسخ‌های تاییدشده را در هر عمقی
     * بارگذاری می‌کند تا پاسخ‌های تودرتو هم نمایش داده شوند.
     *
     * @param  \Illuminate\Support\Collection<int, Comment>  $comments
     */
    protected function loadApprovedReplyTree($comments, int $depth = 1): void
    {
        if ($comments->isEmpty() || $depth > 25) {
            return;
        }

        // یک کوئری برای همه‌ی والدین این سطح (بدون N+1)
        $children = Comment::query()
            ->whereIn('parent_id', $comments->pluck('id'))
            ->where('status', 'approved')
            ->with(['user', 'editor'])
            ->orderByDesc('created_at')
            ->get()
            ->groupBy('parent_id');

        foreach ($comments as $comment) {
            $comment->setRelation('replies', $children->get($comment->id, collect()));
            $this->loadApprovedReplyTree($comment->replies, $depth + 1);
        }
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
     * لایک کردن کامنت (toggle behavior)
     */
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

        $user = $request->user();
        
        if (!$user) {
            return response()->json(['message' => 'برای لایک کردن باید وارد شوید.'], 401);
        }

        // Check if user has already liked this comment
        $existingLike = CommentLike::where('comment_id', $comment->id)
            ->where('user_id', $user->id)
            ->first();

        if ($existingLike) {
            // Unlike: remove the like and decrement counter
            $existingLike->delete();
            $comment->decrement('likes_count');
            $liked = false;
        } else {
            // Like: create the like record and increment counter
            CommentLike::create([
                'comment_id' => $comment->id,
                'user_id' => $user->id,
            ]);
            $comment->increment('likes_count');
            $liked = true;
        }

        return response()->json([
            'liked' => $liked,
            'count' => $comment->likes_count,
        ]);
    }
}
