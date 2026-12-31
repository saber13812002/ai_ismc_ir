<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Service;
use App\Models\ServiceContentLink;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ServiceContentLinkController extends Controller
{
    /**
     * Display all content links for a specific service.
     */
    public function index(Request $request, int $serviceId): JsonResponse
    {
        $service = Service::findOrFail($serviceId);
        
        $links = $service->contentLinks()
            ->with('content:id,title,slug,excerpt,cover_image,published_at')
            ->orderBy('sort_order')
            ->get();

        return response()->json([
            'data' => $links,
        ]);
    }

    /**
     * Store a newly created content link.
     */
    public function store(Request $request, int $serviceId): JsonResponse
    {
        $service = Service::findOrFail($serviceId);

        $validated = $request->validate([
            'content_id' => ['required', 'integer', 'exists:contents,id'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'relation_type' => ['nullable', 'string', 'max:50', 'in:related,tutorial,documentation,announcement'],
        ]);

        // Check if link already exists
        $existing = $service->contentLinks()
            ->where('content_id', $validated['content_id'])
            ->first();

        if ($existing) {
            return response()->json([
                'message' => 'این محتوا قبلاً به این سرویس متصل است.',
            ], 409);
        }

        $link = $service->contentLinks()->create([
            'content_id' => $validated['content_id'],
            'sort_order' => $validated['sort_order'] ?? 0,
            'relation_type' => $validated['relation_type'] ?? 'related',
        ]);

        return response()->json([
            'message' => 'محتوا با موفقیت به سرویس متصل شد.',
            'data' => $link->load('content:id,title,slug'),
        ], 201);
    }

    /**
     * Update the specified content link.
     */
    public function update(Request $request, int $serviceId, int $linkId): JsonResponse
    {
        $service = Service::findOrFail($serviceId);
        $link = $service->contentLinks()->findOrFail($linkId);

        $validated = $request->validate([
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'relation_type' => ['nullable', 'string', 'max:50', 'in:related,tutorial,documentation,announcement'],
        ]);

        $link->update($validated);

        return response()->json([
            'message' => 'اتصال محتوا با موفقیت به‌روزرسانی شد.',
            'data' => $link->fresh()->load('content:id,title,slug'),
        ]);
    }

    /**
     * Remove the specified content link.
     */
    public function destroy(int $serviceId, int $linkId): JsonResponse
    {
        $service = Service::findOrFail($serviceId);
        $link = $service->contentLinks()->findOrFail($linkId);
        $link->delete();

        return response()->json([
            'message' => 'اتصال محتوا با موفقیت حذف شد.',
        ]);
    }

    /**
     * Reorder content links for a service.
     */
    public function reorder(Request $request, int $serviceId): JsonResponse
    {
        $service = Service::findOrFail($serviceId);

        $request->validate([
            'links' => ['required', 'array'],
            'links.*.id' => ['required', 'integer', 'exists:service_content_links,id'],
            'links.*.sort_order' => ['required', 'integer', 'min:0'],
        ]);

        foreach ($request->links as $linkData) {
            ServiceContentLink::where('id', $linkData['id'])
                ->where('service_id', $serviceId)
                ->update(['sort_order' => $linkData['sort_order']]);
        }

        return response()->json([
            'message' => 'ترتیب اتصالات محتوا با موفقیت به‌روزرسانی شد.',
        ]);
    }
}