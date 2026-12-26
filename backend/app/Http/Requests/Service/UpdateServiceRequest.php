<?php

namespace App\Http\Requests\Service;

use Illuminate\Foundation\Http\FormRequest;

class UpdateServiceRequest extends FormRequest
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
        $serviceId = $this->route('service');

        return [
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'en_title' => ['sometimes', 'nullable', 'string', 'max:255'],
            'slug' => ['sometimes', 'required', 'string', 'max:255', 'unique:services,slug,' . $serviceId],
            'description' => ['sometimes', 'required', 'string'],
            'details' => ['sometimes', 'required', 'string'],
            'icon' => ['sometimes', 'required', 'string', 'in:layers,chart,wave,scan,file-search,boxes,database,cloud,headset,building,zap,check,code,mouse,info,spark'],
            'category' => ['sometimes', 'required', 'string', 'max:255'],
            'filter' => ['sometimes', 'required', 'string', 'in:model,media,platform'],
            'uses' => ['sometimes', 'required', 'array'],
            'uses.*' => ['string', 'max:255'],
            'link' => ['nullable', 'url', 'max:255'],
            'is_active' => ['boolean'],
            'sort_order' => ['integer', 'min:0'],
        ];
    }

    /**
     * Get custom messages for validator errors.
     */
    public function messages(): array
    {
        return [
            'title.required' => 'عنوان سرویس الزامی است.',
            'slug.required' => 'نامک سرویس الزامی است.',
            'slug.unique' => 'این نامک قبلاً استفاده شده است.',
            'description.required' => 'توضیحات سرویس الزامی است.',
            'details.required' => 'جزئیات سرویس الزامی است.',
            'icon.required' => 'آیکون سرویس الزامی است.',
            'icon.in' => 'آیکون انتخاب شده معتبر نیست.',
            'category.required' => 'دسته‌بندی سرویس الزامی است.',
            'filter.required' => 'فیلتر سرویس الزامی است.',
            'filter.in' => 'فیلتر انتخاب شده معتبر نیست.',
            'uses.required' => 'موارد استفاده الزامی است.',
            'uses.array' => 'موارد استفاده باید آرایه باشد.',
        ];
    }
}