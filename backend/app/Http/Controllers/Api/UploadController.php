<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Upload\StoreCoverRequest;
use App\Models\ContentAttachment;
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

    /**
     * آپلود پیوست (PDF یا تصویر)
     */
    public function storeAttachment(Request $request): JsonResponse
    {
        $request->validate([
            'file' => 'required|file|max:10240|mimes:pdf,jpg,jpeg,png,gif,webp,zip,rar,doc,docx,xls,xlsx',
            'content_id' => 'required|integer|exists:contents,id',
            'type' => 'nullable|string|max:20',
        ], [
            'file.required' => 'فایل پیوست الزامی است.',
            'file.max' => 'حجم فایل نباید بیش از ۱۰ مگابایت باشد.',
            'file.mimes' => 'فرمت فایل مجاز نیست. فرمت‌های مجاز: PDF، تصویر، ZIP، Word، Excel.',
            'content_id.required' => 'شناسه محتوا الزامی است.',
            'content_id.exists' => 'محتوای مورد نظر یافت نشد.',
        ]);

        $file = $request->file('file');
        $filename = time() . '_' . $file->getClientOriginalName();
        $path = $file->storeAs('attachments', $filename, 'public');

        $attachment = ContentAttachment::create([
            'content_id' => $request->content_id,
            'file_path' => $path,
            'original_name' => $file->getClientOriginalName(),
            'mime_type' => $file->getMimeType(),
            'file_size' => $file->getSize(),
            'type' => $request->input('type', 'attachment'),
        ]);

        return response()->json([
            'message' => 'فایل پیوست با موفقیت آپلود شد.',
            'data' => [
                'id' => $attachment->id,
                'url' => $attachment->url,
                'original_name' => $attachment->original_name,
                'mime_type' => $attachment->mime_type,
                'file_size' => $attachment->file_size,
                'human_size' => $attachment->human_size,
            ],
        ], 201);
    }

    /**
     * حذف پیوست
     */
    public function destroyAttachment(Request $request): JsonResponse
    {
        $request->validate([
            'id' => 'required|integer|exists:content_attachments,id',
        ]);

        $attachment = ContentAttachment::findOrFail($request->id);
        $this->uploadService->deleteByUrl($attachment->file_path);
        $attachment->delete();

        return response()->json([
            'message' => 'فایل پیوست حذف شد.',
        ]);
    }

    /**
     * آپلود فایل رسانه (صوت یا ویدیو) برای ویرایشگر متن
     */
    public function storeMedia(Request $request): JsonResponse
    {
        $request->validate([
            'file' => 'required|file|max:102400|mimes:mp3,wav,ogg,aac,flac,m4a,mp4,webm,ogv,mov,avi,mkv',
            'type' => 'nullable|string|in:audio,video',
        ], [
            'file.required' => 'فایل رسانه الزامی است.',
            'file.max' => 'حجم فایل نباید بیش از ۱۰۰ مگابایت باشد.',
            'file.mimes' => 'فرمت فایل مجاز نیست. فرمت‌های صوتی: MP3, WAV, OGG, AAC, FLAC, M4A — فرمت‌های ویدیویی: MP4, WebM, MOV, MKV.',
        ]);

        $file = $request->file('file');
        $mimeType = $file->getMimeType();
        $type = $request->input('type') ?? (str_starts_with($mimeType, 'audio/') ? 'audio' : 'video');

        $result = $this->uploadService->storeMedia($file, $type);

        return response()->json([
            'message' => 'فایل رسانه با موفقیت آپلود شد.',
            'url' => $result['url'],
            'original_name' => $result['original_name'],
            'mime_type' => $result['mime_type'],
            'file_size' => $result['file_size'],
            'human_size' => $result['human_size'],
        ], 201);
    }

    /**
     * آپلود فایل صوتی MP3 برای محتوا
     */
    public function storeAudio(Request $request): JsonResponse
    {
        $request->validate([
            'file' => 'required|file|mimes:mp3|max:50000',
        ], [
            'file.required' => 'فایل صوتی الزامی است.',
            'file.mimes' => 'فرمت فایل باید MP3 باشد.',
            'file.max' => 'حجم فایل نباید بیش از ۵۰ مگابایت باشد.',
        ]);

        $file = $request->file('file');
        $filename = time() . '_' . $file->getClientOriginalName();
        $path = $file->storeAs('audio', $filename, 'public');

        return response()->json([
            'message' => 'فایل صوتی با موفقیت آپلود شد.',
            'path' => $path,
            'url' => url('storage/' . $path),
            'original_name' => $file->getClientOriginalName(),
            'file_size' => $file->getSize(),
        ], 201);
    }
}
