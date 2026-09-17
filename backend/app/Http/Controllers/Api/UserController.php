<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\User\StoreUserRequest;
use App\Http\Requests\User\UpdateUserRequest;
use App\Http\Resources\UserResource;
use App\Services\UserService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserController extends Controller
{
    public function __construct(
        private UserService $userService
    ) {}

    public function index(Request $request)
    {
        $users = $this->userService->getPaginated($request->only([
            'search', 'status', 'role', 'sort_by', 'sort_dir', 'per_page',
        ]));

        return UserResource::collection($users);
    }

    public function store(StoreUserRequest $request): UserResource
    {
        $user = $this->userService->create(
            $request->only(['name', 'username', 'email', 'password', 'phone', 'avatar', 'status']),
            $request->roles ?? []
        );

        return new UserResource($user);
    }

    public function show(int $user): UserResource
    {
        return new UserResource($this->userService->find($user));
    }

    public function update(UpdateUserRequest $request, int $user): UserResource
    {
        $data = $request->only(['name', 'username', 'email', 'password', 'phone', 'avatar', 'status']);

        if (empty($data['password'])) {
            unset($data['password']);
        }

        $userModel = $this->userService->update(
            $user,
            $data,
            $request->roles
        );

        return new UserResource($userModel);
    }

    public function destroy(Request $request, int $user): JsonResponse
    {
        if ($request->user()->id === $user) {
            return response()->json([
                'message' => 'شما نمی‌توانید حساب کاربری جاری خود را حذف کنید.',
            ], 422);
        }

        try {
            $this->userService->delete($user);

            return response()->json([
                'message' => 'کاربر با موفقیت حذف شد.',
            ]);
        } catch (\InvalidArgumentException $e) {
            return response()->json([
                'message' => $e->getMessage(),
            ], 422);
        }
    }
}
