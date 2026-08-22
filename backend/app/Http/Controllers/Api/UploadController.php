<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Upload\StoreCoverRequest;
use App\Services\UploadService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UploadController extends Controller
{
    public function __construct(
        private UploadService $uploadService
    ) {}

    /**
     * آپلود تصویر کاور با بهینه‌سازی خودکار (WebP + thumbnail)
     */
    public function storeCover(StoreCoverRequest $request): JsonResponse
    {
        $result = $this->uploadService->storeCover($request->file('image'));

        return response()->json([
            'message' => 'تصویر با موفقیت آپلود و بهینه‌سازی شد.',
            'url' => $result['url'],
            'original_url' => $result['original_url'],
            'thumbnail_url' => $result['thumbnail_url'],
        ]);
    }

    /**
     * حذف تصویر کاور
     */
    public function destroyCover(Request $request): JsonResponse
    {
        $request->validate([
            'url' => 'required|string|max:500',
        ]);

        $this->uploadService->deleteByUrl($request->url);

        return response()->json([
            'message' => 'تصویر با موفقیت حذف شد.',
        ]);
    }
}
