<?php

namespace App\Http\Requests\Tag;

use Illuminate\Foundation\Http\FormRequest;

class UpdateTagRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $tagId = $this->route('tag')?->id ?? $this->route('tag');

        return [
            'name' => 'sometimes|required|string|max:255|unique:tags,name,' . $tagId,
            'slug' => 'nullable|string|max:255|unique:tags,slug,' . $tagId,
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
