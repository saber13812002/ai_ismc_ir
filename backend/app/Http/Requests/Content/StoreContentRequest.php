<?php

namespace App\Http\Requests\Content;

use App\Http\Requests\Concerns\ValidatesContentFields;
use Illuminate\Foundation\Http\FormRequest;

class StoreContentRequest extends FormRequest
{
    use ValidatesContentFields;

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return array_merge(
            $this->contentFieldRules(false),
            [
                'status' => 'nullable|in:پیش‌نویس,در انتظار بررسی,منتشر شده,رد شده',
                'type' => 'nullable|in:مقاله,صفحه,خبر',
                'category_id' => 'nullable|integer|exists:categories,id',
                'tags' => 'nullable|array',
                'tags.*' => 'integer|exists:tags,id',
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
            ]
        );
    }
}
