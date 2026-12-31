<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\ContentReviewService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ContentReviewController extends Controller
{
    public function __construct(
        private ContentReviewService $contentReviewService
    ) {}

    /**
     * بررسی سلامت سرویس هوش مصنوعی
     */
    public function status(): JsonResponse
    {
        $health = $this->contentReviewService->checkHealth();

        return response()->json($health);
    }

    /**
     * بررسی محتوا با استفاده از هوش مصنوعی
     */
    public function review(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'body' => 'required|string',
            'excerpt' => 'nullable|string|max:500',
            'slug' => 'nullable|string|max:255',
            'status' => 'nullable|string',
            'type' => 'nullable|string',
            'current_tags' => 'nullable|array',
            'current_tags.*' => 'string|max:255',
        ]);

        try {
            $result = $this->contentReviewService->review($validated);

            return response()->json([
                'data' => $result,
                'provider' => 'active', // می‌توانيم نام provider را هم اضافه کنيم
            ]);

        } catch (\Exception $e) {
            $statusCode = $e->getCode() >= 400 && $e->getCode() < 600 ? $e->getCode() : 500;

            return response()->json([
                'message' => $e->getMessage(),
            ], $statusCode);
        }
    }
}