<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Tag\StoreTagRequest;
use App\Http\Requests\Tag\UpdateTagRequest;
use App\Http\Resources\TagResource;
use App\Services\TagService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TagController extends Controller
{
    public function __construct(
        private TagService $tagService
    ) {}

    public function index(Request $request)
    {
        $tags = $this->tagService->getPaginated(
            $request->only(['search', 'per_page'])
        );

        return TagResource::collection($tags);
    }

    public function store(StoreTagRequest $request): TagResource
    {
        return new TagResource(
            $this->tagService->create(
                $request->only(['name', 'slug'])
            )
        );
    }

    public function show(int $tag): TagResource
    {
        return new TagResource(
            $this->tagService->find($tag)
        );
    }

    public function update(UpdateTagRequest $request, int $tag): TagResource
    {
        return new TagResource(
            $this->tagService->update(
                $tag,
                $request->only(['name', 'slug'])
            )
        );
    }

    public function destroy(int $tag): JsonResponse
    {
        $this->tagService->delete($tag);

        return response()->json([
            'message' => 'کلیدواژه با موفقیت حذف شد.',
        ]);
    }
}
