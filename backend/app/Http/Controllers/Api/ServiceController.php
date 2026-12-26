<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Service\StoreServiceRequest;
use App\Http\Requests\Service\UpdateServiceRequest;
use App\Http\Resources\ServiceResource;
use App\Models\Service;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ServiceController extends Controller
{
    /**
     * Display a listing of active services.
     */
    public function index(): JsonResponse
    {
        $services = Service::active()
            ->ordered()
            ->get();

        return response()->json([
            'data' => ServiceResource::collection($services),
        ]);
    }

    /**
     * Store a newly created service.
     */
    public function store(StoreServiceRequest $request): JsonResponse
    {
        $service = Service::create($request->validated());

        return response()->json([
            'message' => 'سرویس با موفقیت ایجاد شد.',
            'data' => new ServiceResource($service),
        ], 201);
    }

    /**
     * Display the specified service.
     */
    public function show(string $slug): JsonResponse
    {
        $service = Service::where('slug', $slug)->firstOrFail();

        return response()->json([
            'data' => new ServiceResource($service),
        ]);
    }

    /**
     * Update the specified service.
     */
    public function update(UpdateServiceRequest $request, int $id): JsonResponse
    {
        $service = Service::findOrFail($id);
        $service->update($request->validated());

        return response()->json([
            'message' => 'سرویس با موفقیت به‌روزرسانی شد.',
            'data' => new ServiceResource($service),
        ]);
    }

    /**
     * Remove the specified service.
     */
    public function destroy(int $id): JsonResponse
    {
        $service = Service::findOrFail($id);
        $service->delete();

        return response()->json([
            'message' => 'سرویس با موفقیت حذف شد.',
        ]);
    }

    /**
     * Update sort orders for services.
     */
    public function reorder(Request $request): JsonResponse
    {
        $request->validate([
            'services' => ['required', 'array'],
            'services.*.id' => ['required', 'integer', 'exists:services,id'],
            'services.*.sort_order' => ['required', 'integer', 'min:0'],
        ]);

        foreach ($request->services as $serviceData) {
            Service::where('id', $serviceData['id'])
                ->update(['sort_order' => $serviceData['sort_order']]);
        }

        return response()->json([
            'message' => 'ترتیب سرویس‌ها با موفقیت به‌روزرسانی شد.',
        ]);
    }
}