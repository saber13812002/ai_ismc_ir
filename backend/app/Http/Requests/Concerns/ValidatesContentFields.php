<?php

namespace App\Http\Requests\Concerns;

trait ValidatesContentFields
{
    /**
     * قوانین اعتبارسنجی مشترک برای فیلدهای محتوا
     * این trait به عنوان منبع حقیقت واحد (Single Source of Truth) عمل می‌کند
     */
    protected function contentFieldRules(bool $isUpdate = false): array
    {
        $contentId = $this->route('content')?->id ?? $this->route('content');
        
        return [
            'title' => $isUpdate ? 'sometimes|required|string|max:255' : 'required|string|max:255',
            'slug' => $isUpdate 
                ? "nullable|string|max:255|unique:contents,slug," . $contentId
                : "nullable|string|max:255|unique:contents,slug",
            'body' => $isUpdate ? 'sometimes|required|string' : 'required|string',
            'excerpt' => 'nullable|string|max:500',
            'cover_image' => 'nullable|string|max:255',
            'meta_title' => 'nullable|string|max:255',
            'meta_description' => 'nullable|string|max:500',
            'canonical_url' => 'nullable|string|max:255',
            'og_image' => 'nullable|string|max:255',
        ];
    }

    /**
     * پیام‌های فارسی استاندارد برای اعتبارسنجی فیلدهای محتوا
     */
    protected function contentFieldMessages(): array
    {
        return [
            'title.required' => 'وارد کردن عنوان الزامی است.',
            'title.max' => 'عنوان نباید بیش از ۲۵۵ کاراکتر باشد.',
            'body.required' => 'وارد کردن محتوای متن الزامی است.',
            'slug.unique' => 'این نامک قبلاً ثبت شده است.',
            'excerpt.max' => 'خلاصه نباید بیش از ۵۰۰ کاراکتر باشد.',
            'meta_title.max' => 'عنوان متا نباید بیش از ۲۵۵ کاراکتر باشد.',
            'meta_description.max' => 'توضیحات متا نباید بیش از ۵۰۰ کاراکتر باشد.',
            'canonical_url.max' => 'آدرس canonical نباید بیش از ۲۵۵ کاراکتر باشد.',
            'og_image.max' => 'آدرس تصویر OG نباید بیش از ۲۵۵ کاراکتر باشد.',
        ];
    }
}