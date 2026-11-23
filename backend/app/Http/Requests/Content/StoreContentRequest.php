<?php

namespace App\Http\Requests\Content;

use Illuminate\Foundation\Http\FormRequest;

class StoreContentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255|unique:contents,slug',
            'body' => 'required|string',
            'excerpt' => 'nullable|string|max:500',
            'cover_image' => 'nullable|string|max:255',
            'status' => 'nullable|in:پیش‌نویس,در انتظار بررسی,منتشر شده,رد شده',
            'type' => 'nullable|in:مقاله,صفحه,خبر',
            'category_id' => 'nullable|integer|exists:categories,id',
            'tags' => 'nullable|array',
            'tags.*' => 'integer|exists:tags,id',
            'meta_title' => 'nullable|string|max:255',
            'meta_description' => 'nullable|string|max:500',
            'canonical_url' => 'nullable|string|max:255',
            'og_image' => 'nullable|string|max:255',
            'schema_markup' => 'nullable|array',
            // تیک‌های باکس نبض امروز: true → now، false → null
            'short_read_at' => 'nullable|boolean',
            'deep_read_at' => 'nullable|boolean',
            'audio_at' => 'nullable|boolean',
            'featured_at' => 'nullable|boolean',
        ];
    }

    public function messages(): array
    {
        return [
            'title.required' => 'وارد کردن عنوان الزامی است.',
            'title.max' => 'عنوان نباید بیش از ۲۵۵ کاراکتر باشد.',
            'body.required' => 'وارد کردن محتوای متن الزامی است.',
            'slug.unique' => 'این نامک قبلاً ثبت شده است.',
            'status.in' => 'وضعیت نامعتبر است.',
            'type.in' => 'نوع محتوا نامعتبر است.',
            'category_id.exists' => 'دسته‌بندی انتخاب شده نامعتبر است.',
            'tags.*.exists' => 'کلیدواژه انتخاب شده نامعتبر است.',
            'excerpt.max' => 'خلاصه نباید بیش از ۵۰۰ کاراکتر باشد.',
        ];
    }
}
