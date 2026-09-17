<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Category\StoreCategoryRequest;
use App\Http\Requests\Category\UpdateCategoryRequest;
use App\Http\Resources\CategoryResource;
use App\Services\CategoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CategoryController extends Controller
{
    public function __construct(
        private CategoryService $categoryService
    ) {}

    public function index(Request $request)
    {
        if ($request->boolean('tree')) {
            return CategoryResource::collection(
                $this->categoryService->getTree()
            );
        }

        $categories = $this->categoryService->getPaginated(
            $request->only(['search', 'is_active', 'parent_id', 'per_page'])
        );

        return CategoryResource::collection($categories);
    }

    public function store(StoreCategoryRequest $request): CategoryResource
    {
        return new CategoryResource(
            $this->categoryService->create(
                $request->only(['name', 'slug', 'parent_id', 'description', 'image', 'is_active'])
            )
        );
    }

    public function show(int $category): CategoryResource
    {
        return new CategoryResource(
            $this->categoryService->find($category)
        );
    }

    public function update(UpdateCategoryRequest $request, int $category): CategoryResource
    {
        return new CategoryResource(
            $this->categoryService->update(
                $category,
                $request->only(['name', 'slug', 'parent_id', 'description', 'image', 'is_active'])
            )
        );
    }

    public function destroy(int $category): JsonResponse
    {
        $this->categoryService->delete($category);

        return response()->json([
            'message' => 'دسته با موفقیت حذف شد.',
        ]);
    }
}
