<?php

namespace App\Helpers;

class PersianSlug
{
    /**
     * تولید نامک فارسی از یک رشته.
     * جایگزینی فاصله‌ها با خط تیره و حذف کاراکترهای اضافی.
     */
    public static function make(string $title): string
    {
        $title = trim($title);

        // جایگزینی فاصله‌های زائد با خط تیره
        $title = preg_replace('/[\s\._\/]+/u', '-', $title);

        // حذف کاراکترهای غیرمجاز (فارسی، اعداد، خط تیره مجاز)
        $title = preg_replace('/[^\p{Arabic}\p{L}\p{N}\-]/u', '', $title);

        // حذف خط تیره‌های تکراری
        $title = preg_replace('/-+/', '-', $title);

        // حذف خط تیره از ابتدا و انتها
        $title = trim($title, '-');

        return $title;
    }

    /**
     * تولید نامک یکتا با پسوند تصادفی.
     */
    public static function unique(string $title, int $length = 5): string
    {
        $base = self::make($title);
        $suffix = substr(bin2hex(random_bytes($length)), 0, $length);

        return $base . '-' . $suffix;
    }
}
