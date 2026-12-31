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
     * Display a listing of services.
     *
     * When authenticated (admin panel), returns a paginated response with
     * meta information and supports search/category filters.
     * For public requests, returns the flat ordered list.
     */
    public function index(Request $request): JsonResponse
    {
        if ($request->user()) {
            $query = Service::query();

            if ($search = $request->query('search')) {
                $query->where(function ($q) use ($search) {
                    $q->where('title', 'like', "%{$search}%")
                        ->orWhere('en_title', 'like', "%{$search}%")
                        ->orWhere('slug', 'like', "%{$search}%");
                });
            }

            if ($category = $request->query('category')) {
                $query->where('category', $category);
            }

            $perPage = min((int) $request->query('per_page', 15), 50);
            $services = $query->orderBy('sort_order')->paginate($perPage);

            return response()->json([
                'data' => ServiceResource::collection($services),
                'meta' => [
                    'current_page' => $services->currentPage(),
                    'last_page' => $services->lastPage(),
                    'per_page' => $services->perPage(),
                    'total' => $services->total(),
                    'from' => $services->firstItem() ?? 0,
                    'to' => $services->lastItem() ?? 0,
                ],
            ]);
        }

        $services = Service::active()
            ->ordered()
            ->get()
            ->map(function (Service $service) {
                if (! $service->is_published) {
                    $service->link = null;
                }

                return $service;
            });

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
     * Display the specified service (by numeric ID or slug).
     */
    public function show(string $slug): JsonResponse
    {
        $column = ctype_digit($slug) ? 'id' : 'slug';
        $service = Service::with(['contents' => function ($query) {
            $query->select('contents.id', 'contents.title', 'contents.slug', 'contents.excerpt', 'contents.cover_image', 'contents.published_at', 'service_content_links.relation_type', 'service_content_links.sort_order');
        }])->where($column, $slug)->firstOrFail();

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