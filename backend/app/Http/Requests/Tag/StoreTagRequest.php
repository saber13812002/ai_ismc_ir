<?php

namespace App\Http\Requests\Tag;

use Illuminate\Foundation\Http\FormRequest;

class StoreTagRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => 'required|string|max:255|unique:tags,name',
            'slug' => 'nullable|string|max:255|unique:tags,slug',
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'وارد کردن نام کلیدواژه الزامی است.',
            'name.unique' => 'این کلیدواژه قبلاً ثبت شده است.',
            'slug.unique' => 'این نامک قبلاً ثبت شده است.',
        ];
    }
}
