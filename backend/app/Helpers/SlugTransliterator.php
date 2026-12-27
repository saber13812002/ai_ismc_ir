<?php

namespace App\Helpers;

class SlugTransliterator
{
    private static array $map = [
        'ا' => 'a', 'ب' => 'b', 'پ' => 'p', 'ت' => 't', 'ث' => 's',
        'ج' => 'j', 'چ' => 'ch', 'ح' => 'h', 'خ' => 'kh', 'د' => 'd',
        'ذ' => 'z', 'ر' => 'r', 'ز' => 'z', 'ژ' => 'zh', 'س' => 's',
        'ش' => 'sh', 'ص' => 's', 'ض' => 'z', 'ط' => 't', 'ظ' => 'z',
        'ع' => 'a', 'غ' => 'gh', 'ف' => 'f', 'ق' => 'q', 'ک' => 'k',
        'گ' => 'g', 'ل' => 'l', 'م' => 'm', 'ن' => 'n', 'ه' => 'h',
        'ی' => 'i', 'ئ' => 'e', 'ؤ' => 'o', 'إ' => 'e', 'آ' => 'a',
        'ة' => 'h', 'ى' => 'a', '۰' => '0', '۱' => '1', '۲' => '2',
        '۳' => '3', '۴' => '4', '۵' => '5', '۶' => '6', '۷' => '7',
        '۸' => '8', '۹' => '9',
        // Additional mappings for better transliteration
        'ل' => 'l', 'ا' => 'a', 'م' => 'm',
    ];

    public static function transliterate(string $text): string
    {
        // Replace Persian/Arabic characters with English equivalents
        $result = '';
        for ($i = 0; $i < mb_strlen($text); $i++) {
            $char = mb_substr($text, $i, 1);
            $result .= self::$map[$char] ?? $char;
        }
        
        // Clean up: lowercase, replace spaces with hyphens, remove invalid chars
        $result = mb_strtolower($result);
        $result = preg_replace('/[\s_\/]+/', '-', $result);
        $result = preg_replace('/[^a-z0-9\-]/', '', $result);
        $result = preg_replace('/-+/', '-', $result);
        $result = trim($result, '-');
        
        return $result;
    }

    public static function generateFromTitle(string $title): string
    {
        $slug = self::transliterate($title);
        return $slug ?: 'article-' . time();
    }
}