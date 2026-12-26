<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Service\UpdateServiceSectionRequest;
use App\Http\Resources\ServiceSectionResource;
use App\Models\ServiceSection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ServiceSectionController extends Controller
{
    /**
     * Display a listing of sections.
     *
     * Returns a flat ordered array, optionally filtered by section_type.
     */
    public function index(Request $request): JsonResponse
    {
        $query = ServiceSection::query();

        if ($type = $request->query('section_type')) {
            $query->where('section_type', $type);
        }

        $sections = $query->orderBy('sort_order')->get();

        return response()->json([
            'data' => ServiceSectionResource::collection($sections),
            'meta' => [
                'total' => $sections->count(),
            ],
        ]);
    }

    /**
     * Store a newly created section.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'section_type' => ['required', 'string', Rule::in(['hero', 'advantages', 'workflow', 'cta'])],
            'title' => ['nullable', 'string', 'max:255'],
            'subtitle' => ['nullable', 'string', 'max:255'],
            'content' => ['required', 'array'],
            'is_active' => ['boolean'],
            'sort_order' => ['integer', 'min:0'],
        ], [
            'section_type.required' => 'نوع بخش الزامی است.',
            'section_type.in' => 'نوع بخش انتخاب شده معتبر نیست.',
            'content.required' => 'محتوا الزامی است.',
            'content.array' => 'محتوا باید آرایه باشد.',
        ]);

        $section = ServiceSection::create($validated);

        return response()->json([
            'message' => 'بخش با موفقیت ایجاد شد.',
            'data' => new ServiceSectionResource($section),
        ], 201);
    }

    /**
     * Display the specified section.
     */
    public function show(int $id): JsonResponse
    {
        $section = ServiceSection::findOrFail($id);

        return response()->json([
            'data' => new ServiceSectionResource($section),
        ]);
    }

    /**
     * Update the specified section.
     */
    public function update(UpdateServiceSectionRequest $request, int $id): JsonResponse
    {
        $section = ServiceSection::findOrFail($id);
        $section->update($request->validated());

        return response()->json([
            'message' => 'بخش با موفقیت به‌روزرسانی شد.',
            'data' => new ServiceSectionResource($section),
        ]);
    }

    /**
     * Remove the specified section.
     */
    public function destroy(int $id): JsonResponse
    {
        $section = ServiceSection::findOrFail($id);
        $section->delete();

        return response()->json([
            'message' => 'بخش با موفقیت حذف شد.',
        ]);
    }
}