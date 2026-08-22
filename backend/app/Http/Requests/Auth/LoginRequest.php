<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;

class LoginRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'identifier' => 'required|string|max:255',
            'password' => 'required|string|min:1|max:255',
        ];
    }

    public function messages(): array
    {
        return [
            'identifier.required' => 'وارد کردن ایمیل، نام کاربری یا شماره تلفن الزامی است.',
            'password.required' => 'وارد کردن رمز عبور الزامی است.',
        ];
    }
}
