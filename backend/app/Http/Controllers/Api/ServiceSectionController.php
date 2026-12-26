<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Service\UpdateServiceSectionRequest;
use App\Http\Resources\ServiceSectionResource;
use App\Models\ServiceSection;
use Illuminate\Http\JsonResponse;

class ServiceSectionController extends Controller
{
    /**
     * Display all active sections grouped by type.
     */
    public function index(): JsonResponse
    {
        $sections = ServiceSection::active()
            ->ordered()
            ->get()
            ->groupBy('section_type');

        return response()->json([
            'data' => $sections->map(function ($group) {
                return ServiceSectionResource::collection($group);
            }),
        ]);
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
}