<?php

namespace App\Http\Requests\Upload;

use Illuminate\Foundation\Http\FormRequest;

class StoreCoverRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'image' => 'required|image|mimes:jpeg,png,jpg,gif,webp,svg|max:10240',
        ];
    }

    public function messages(): array
    {
        return [
            'image.required' => 'انتخاب تصویر الزامی است.',
            'image.image' => 'فایل انتخاب‌شده باید تصویر باشد.',
            'image.mimes' => 'فرمت تصویر باید jpeg، png، gif، webp یا svg باشد.',
            'image.max' => 'حجم تصویر نباید بیش از ۱۰ مگابایت باشد.',
        ];
    }
}
