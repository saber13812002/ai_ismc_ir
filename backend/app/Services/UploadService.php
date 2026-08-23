<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Intervention\Image\ImageManager;
use Intervention\Image\Drivers\Gd\Driver;

class UploadService
{
    private ImageManager $imageManager;

    public function __construct()
    {
        $this->imageManager = new ImageManager(new Driver());
    }

    /**
     * ذخیره تصویر و تولید خودکار نسخه بهینه WebP و thumbnail.
     *
     * فایل اصلی همیشه نگه‌داری می‌شود.
     *
     * @return array{url: string, original_url: string, thumbnail_url: ?string}
     */
    public function storeCover(UploadedFile $file): array
    {
        $disk = Storage::disk('public');
        $id = (string) Str::uuid();
        $ext = $this->extension($file);

        // پوشه اختصاصی هر آپلود (اصل + مشتقات کنار هم)
        $dir = "covers/{$id}";

        // ۱) ذخیره فایل اصلی (بدون تغییر — همیشه نگه‌داری می‌شود)
        $originalName = "original.{$ext}";
        $originalPath = $disk->putFileAs($dir, $file, $originalName);

        // SVG و GIF متحرک قابل تبدیل نیستند؛ بدون تغییر باقی می‌مانند
        if (in_array($ext, ['svg', 'gif'], true)) {
            return [
                'url' => $this->publicUrl($originalPath),
                'original_url' => $this->publicUrl($originalPath),
                'thumbnail_url' => null,
            ];
        }

        try {
            $optimizedPath = $this->makeOptimizedWebp($file, $dir);
            $thumbPath = $this->makeThumbnailWebp($file, $dir);
        } catch (\Throwable $e) {
            // اگر پردازش تصویر شکست خورد، فایل اصلی را برمی‌گردانیم تا آپلود ناقص نماند
            report($e);

            return [
                'url' => $this->publicUrl($originalPath),
                'original_url' => $this->publicUrl($originalPath),
                'thumbnail_url' => null,
            ];
        }

        return [
            'url' => $this->publicUrl($optimizedPath),
            'original_url' => $this->publicUrl($originalPath),
            'thumbnail_url' => $this->publicUrl($thumbPath),
        ];
    }

    /**
     * تولید نسخه بهینه WebP (تغییر اندازه + فشرده‌سازی)
     */
    private function makeOptimizedWebp(UploadedFile $file, string $dir): string
    {
        $maxWidth = (int) config('upload.max_width', 1600);
        $quality = (int) config('upload.quality', 80);

        $image = $this->imageManager->read($file->getRealPath())->orient();
        if ($image->width() > $maxWidth) {
            $image->scaleDown(width: $maxWidth);
        }

        $path = "{$dir}/image.webp";
        Storage::disk('public')->put($path, (string) $image->toWebp($quality));

        return $path;
    }

    /**
     * تولید تصویر بندانگشتی (thumbnail) WebP
     */
    private function makeThumbnailWebp(UploadedFile $file, string $dir): string
    {
        $thumbWidth = (int) config('upload.thumb_width', 400);
        $thumbQuality = (int) config('upload.thumb_quality', 75);

        $image = $this->imageManager->read($file->getRealPath())->orient();
        if ($image->width() > $thumbWidth) {
            $image->scaleDown(width: $thumbWidth);
        }

        $path = "{$dir}/thumb.webp";
        Storage::disk('public')->put($path, (string) $image->toWebp($thumbQuality));

        return $path;
    }

    /**
     * حذف فایل(های) ذخیره‌شده با استفاده از آدرس URL.
     * ساختار جدید کل پوشه آپلود را حذف می‌کند؛ ساختار قدیمی فقط همان فایل را.
     */
    public function deleteByUrl(?string $url): void
    {
        if (!$url || !$this->isStoredUrl($url)) {
            return;
        }

        $path = $this->pathFromUrl($url);
        if (!$path) {
            return;
        }

        $disk = Storage::disk('public');
        $segments = explode('/', $path);

        // ساختار جدید: covers/{id}/image.webp → حذف کل پوشه (اصل + مشتقات)
        if (count($segments) >= 3 && $segments[0] === 'covers') {
            $dir = $segments[0] . '/' . $segments[1];
            if ($disk->exists($dir)) {
                $disk->deleteDirectory($dir);
            }

            return;
        }

        // ساختار قدیمی: covers/file.ext → حذف تک فایل
        if ($disk->exists($path)) {
            $disk->delete($path);
        }
    }

    /**
     * آیا این آدرس متعلق به storage خودمان است؟
     */
    public function isStoredUrl(string $url): bool
    {
        return str_contains($url, '/storage/');
    }

    /**
     * استخراج مسیر فایل از آدرس کامل
     */
    public function pathFromUrl(string $url): ?string
    {
        $marker = '/storage/';
        $pos = strpos($url, $marker);

        if ($pos === false) {
            return null;
        }

        return substr($url, $pos + strlen($marker));
    }

    /**
     * پسوند امن فایل بر اساس mime یا نام فایل
     */
    private function extension(UploadedFile $file): string
    {
        $ext = strtolower((string) $file->getClientOriginalExtension());

        if (!$ext) {
            $ext = strtolower((string) $file->extension());
        }

        // پسوندهای مجاز؛ در غیر این صورت jpg
        $allowed = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'];
        if (!in_array($ext, $allowed, true)) {
            $ext = 'jpg';
        }

        return $ext === 'jpeg' ? 'jpg' : $ext;
    }

    /**
     * ساخت آدرس عمومی فایل
     */
    private function publicUrl(string $path): string
    {
        return url('storage/' . $path);
    }

    /**
     * آپلود فایل رسانه (صوت یا ویدیو) به storage
     *
     * @return array{url: string, original_name: string, mime_type: string, file_size: int, human_size: string}
     */
    public function storeMedia(UploadedFile $file, string $type = 'media'): array
    {
        $disk = Storage::disk('public');
        $id = (string) Str::uuid();
        $ext = strtolower($file->getClientOriginalExtension()) ?: $this->getExtensionFromMime($file->getMimeType());

        $dir = "media/{$type}/{$id}";
        $filename = "file.{$ext}";
        $path = $file->storeAs($dir, $filename, 'public');

        return [
            'url' => $this->publicUrl($path),
            'original_name' => $file->getClientOriginalName(),
            'mime_type' => $file->getMimeType(),
            'file_size' => $file->getSize(),
            'human_size' => $this->humanFileSize($file->getSize()),
        ];
    }

    /**
     * پسوند فایل بر اساس mime type
     */
    private function getExtensionFromMime(string $mime): string
    {
        $map = [
            'audio/mpeg' => 'mp3',
            'audio/mp3' => 'mp3',
            'audio/wav' => 'wav',
            'audio/ogg' => 'ogg',
            'audio/aac' => 'aac',
            'audio/flac' => 'flac',
            'audio/x-m4a' => 'm4a',
            'audio/mp4' => 'm4a',
            'video/mp4' => 'mp4',
            'video/webm' => 'webm',
            'video/ogg' => 'ogv',
            'video/quicktime' => 'mov',
            'video/x-msvideo' => 'avi',
            'video/x-matroska' => 'mkv',
        ];

        return $map[$mime] ?? 'bin';
    }

    /**
     * تبدیل حجم فایل به صورت خوانا
     */
    private function humanFileSize(int $bytes): string
    {
        $units = ['B', 'KB', 'MB', 'GB'];
        $i = 0;
        $size = (float) $bytes;

        while ($size >= 1024 && $i < count($units) - 1) {
            $size /= 1024;
            $i++;
        }

        return round($size, 1) . ' ' . $units[$i];
    }
}
