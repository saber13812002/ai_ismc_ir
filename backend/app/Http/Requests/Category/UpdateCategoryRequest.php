<?php

namespace App\Http\Requests\Category;

use Illuminate\Foundation\Http\FormRequest;

class UpdateCategoryRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $categoryId = $this->route('category')?->id ?? $this->route('category');

        return [
            'name' => 'sometimes|required|string|max:255',
            'slug' => 'nullable|string|max:255|unique:categories,slug,' . $categoryId,
            'parent_id' => 'nullable|integer|exists:categories,id',
            'description' => 'nullable|string|max:1000',
            'image' => 'nullable|string|max:500',
            'is_active' => 'nullable|boolean',
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'وارد کردن نام دسته الزامی است.',
            'slug.unique' => 'این نامک قبلاً ثبت شده است.',
            'parent_id.exists' => 'دسته والد نامعتبر است.',
            'description.max' => 'توضیحات نباید بیش از ۱۰۰۰ کاراکتر باشد.',
        ];
    }
}
