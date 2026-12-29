<?php

namespace App\Http\Requests\Content;

use App\Http\Requests\Concerns\ValidatesContentFields;
use Illuminate\Foundation\Http\FormRequest;

class UpdateContentRequest extends FormRequest
{
    use ValidatesContentFields;

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return array_merge(
            $this->contentFieldRules(true),
            [
                'status' => 'sometimes|in:پیش‌نویس,در انتظار بررسی,منتشر شده,رد شده',
                'type' => 'sometimes|in:مقاله,صفحه,خبر',
                'category_id' => 'nullable|integer|exists:categories,id',
                'rejection_reason' => 'nullable|string|max:1000',
                'tags' => 'nullable|array',
                'tags.*' => 'integer|exists:tags,id',
                'change_note' => 'nullable|string|max:500',
                'schema_markup' => 'nullable|array',
                // تیک‌های باکس نبض امروز: true → now، false → null
                'short_read_at' => 'nullable|boolean',
                'deep_read_at' => 'nullable|boolean',
                'audio_at' => 'nullable|boolean',
                'featured_at' => 'nullable|boolean',
            ]
        );
    }

    public function messages(): array
    {
        return array_merge(
            $this->contentFieldMessages(),
            [
                'status.in' => 'وضعیت نامعتبر است.',
                'type.in' => 'نوع محتوا نامعتبر است.',
                'category_id.exists' => 'دسته‌بندی انتخاب شده نامعتبر است.',
                'tags.*.exists' => 'کلیدواژه انتخاب شده نامعتبر است.',
                'rejection_reason.max' => 'دلیل رد نباید بیش از ۱۰۰۰ کاراکتر باشد.',
            ]
        );
    }
}
