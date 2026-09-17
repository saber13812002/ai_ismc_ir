<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\MenuItemResource;
use App\Models\MenuItem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MenuItemController extends Controller
{
    public function index(Request $request)
    {
        $query = MenuItem::query();

        if ($location = $request->get('location')) {
            $query->where('location', $location);
        }

        // ساخت درختواره
        if ($request->boolean('tree')) {
            $items = $query->whereNull('parent_id')
                ->with('children')
                ->orderBy('sort_order')
                ->get();
            return MenuItemResource::collection($items);
        }

        $items = $query->orderBy('sort_order')->get();
        return MenuItemResource::collection($items);
    }

    public function store(Request $request): MenuItemResource
    {
        $data = $request->validate([
            'title' => 'required|string|max:255',
            'url' => 'required|string|max:255',
            'type' => 'nullable|string|in:link,category,page,external',
            'parent_id' => 'nullable|exists:menu_items,id',
            'location' => 'nullable|string|in:main,footer,header',
            'sort_order' => 'nullable|integer',
            'is_active' => 'boolean',
            'icon' => 'nullable|string|max:50',
        ]);

        return new MenuItemResource(MenuItem::create($data));
    }

    public function show(MenuItem $menu): MenuItemResource
    {
        return new MenuItemResource($menu->load('children'));
    }

    public function update(Request $request, MenuItem $menu): MenuItemResource
    {
        $data = $request->validate([
            'title' => 'sometimes|required|string|max:255',
            'url' => 'sometimes|required|string|max:255',
            'type' => 'nullable|string|in:link,category,page,external',
            'parent_id' => 'nullable|exists:menu_items,id',
            'location' => 'nullable|string|in:main,footer,header',
            'sort_order' => 'nullable|integer',
            'is_active' => 'boolean',
            'icon' => 'nullable|string|max:50',
        ]);

        $menu->update($data);

        return new MenuItemResource($menu->load('children'));
    }

    public function destroy(MenuItem $menu): JsonResponse
    {
        $menu->delete();

        return response()->json([
            'message' => 'آیتم منو با موفقیت حذف شد.',
        ]);
    }
}
