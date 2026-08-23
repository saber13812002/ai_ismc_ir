<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CommentResource;
use App\Models\Comment;
use App\Models\Content;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicCommentController extends Controller
{
    /**
     * کامنت‌های تایید شده یک محتوا (عمومی)
     */
    public function index(string $slug): JsonResponse
    {
        $content = Content::published()
            ->where('type', '!=', 'صفحه')
            ->where('slug', $slug)
            ->first();

        if (!$content) {
            return response()->json(['message' => 'محتوا یافت نشد.'], 404);
        }

        $comments = Comment::approved()
            ->where('content_id', $content->id)
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'data' => CommentResource::collection($comments),
            'count' => $comments->count(),
        ]);
    }

    /**
     * ارسال کامنت جدید
     */
    public function store(Request $request, string $slug): JsonResponse
    {
        $content = Content::published()
            ->where('type', '!=', 'صفحه')
            ->where('slug', $slug)
            ->first();

        if (!$content) {
            return response()->json(['message' => 'محتوا یافت نشد.'], 404);
        }

        $data = $request->validate([
            'name' => 'required|string|max:100',
            'email' => 'nullable|email|max:150',
            'body' => 'required|string|max:2000',
        ], [
            'name.required' => 'نام الزامی است.',
            'name.max' => 'نام نباید بیش از ۱۰۰ کاراکتر باشد.',
            'email.email' => 'ایمیل معتبر نیست.',
            'body.required' => 'متن کامنت الزامی است.',
            'body.max' => 'متن کامنت نباید بیش از ۲۰۰۰ کاراکتر باشد.',
        ]);

        $comment = Comment::create([
            'content_id' => $content->id,
            'name' => $data['name'],
            'email' => $data['email'] ?? null,
            'body' => $data['body'],
            'ip_address' => $request->ip(),
        ]);

        return response()->json([
            'message' => 'کامنت شما ثبت شد و پس از تایید مدیر نمایش داده خواهد شد.',
            'data' => new CommentResource($comment),
        ], 201);
    }
}
