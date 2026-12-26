<?php

namespace App\Http\Requests\Service;

use Illuminate\Foundation\Http\FormRequest;

class UpdateServiceSectionRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'title' => ['sometimes', 'nullable', 'string', 'max:255'],
            'subtitle' => ['sometimes', 'nullable', 'string', 'max:255'],
            'content' => ['sometimes', 'required', 'array'],
            'is_active' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0'],
        ];
    }

    /**
     * Get custom messages for validator errors.
     */
    public function messages(): array
    {
        return [
            'title.string' => 'عنوان باید رشته باشد.',
            'title.max' => 'عنوان نمی‌تواند بیش از ۲۵۵ کاراکتر باشد.',
            'subtitle.string' => 'زیرعنوان باید رشته باشد.',
            'subtitle.max' => 'زیرعنوان نمی‌تواند بیش از ۲۵۵ کاراکتر باشد.',
            'content.required' => 'محتوا الزامی است.',
            'content.array' => 'محتوا باید آرایه باشد.',
        ];
    }
}