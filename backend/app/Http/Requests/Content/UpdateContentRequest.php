<?php

namespace App\Http\Requests\Content;

use Illuminate\Foundation\Http\FormRequest;

class UpdateContentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $contentId = $this->route('content')?->id ?? $this->route('content');

        return [
            'title' => 'sometimes|required|string|max:255',
            'slug' => 'nullable|string|max:255|unique:contents,slug,' . $contentId,
            'body' => 'sometimes|required|string',
            'excerpt' => 'nullable|string|max:500',
            'cover_image' => 'nullable|string|max:255',
            'status' => 'sometimes|in:پیش‌نویس,در انتظار بررسی,منتشر شده,رد شده',
            'type' => 'sometimes|in:مقاله,صفحه,خبر',
            'category_id' => 'nullable|integer|exists:categories,id',
            'rejection_reason' => 'nullable|string|max:1000',
            'tags' => 'nullable|array',
            'tags.*' => 'integer|exists:tags,id',
            'change_note' => 'nullable|string|max:500',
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
            'body.required' => 'وارد کردن محتوای متن الزامی است.',
            'slug.unique' => 'این نامک قبلاً ثبت شده است.',
            'status.in' => 'وضعیت نامعتبر است.',
            'type.in' => 'نوع محتوا نامعتبر است.',
            'category_id.exists' => 'دسته‌بندی انتخاب شده نامعتبر است.',
            'tags.*.exists' => 'کلیدواژه انتخاب شده نامعتبر است.',
            'rejection_reason.max' => 'دلیل رد نباید بیش از ۱۰۰۰ کاراکتر باشد.',
        ];
    }
}
