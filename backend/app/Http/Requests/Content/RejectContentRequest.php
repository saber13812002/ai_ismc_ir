<?php

namespace App\Http\Requests\Content;

use Illuminate\Foundation\Http\FormRequest;

class RejectContentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'rejection_reason' => 'required|string|max:1000',
        ];
    }

    public function messages(): array
    {
        return [
            'rejection_reason.required' => 'وارد کردن دلیل رد الزامی است.',
            'rejection_reason.max' => 'دلیل رد نباید بیش از ۱۰۰۰ کاراکتر باشد.',
        ];
    }
}
