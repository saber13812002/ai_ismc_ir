<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Resources\UserResource;
use App\Services\AuthService;
use App\Services\RecaptchaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AuthController extends Controller
{
    public function __construct(
        private AuthService $authService,
        private RecaptchaService $recaptchaService
    ) {}

    public function login(LoginRequest $request): JsonResponse
    {
        // بررسی گوگل reCAPTCHA (در صورت فعال بودن)
        $this->recaptchaService->verify(
            $request->input('captcha_token'),
            $request->ip()
        );

        $result = $this->authService->login(
            $request->identifier,
            $request->password,
            $request->ip()
        );

        if (!empty($result['requires_two_factor'])) {
            return response()->json([
                'message' => 'کد تأیید دومرحله‌ای ارسال شد.',
                'requires_two_factor' => true,
                'two_factor_user_id' => $result['two_factor_user_id'],
            ]);
        }

        return response()->json([
            'message' => 'ورود موفقیت‌آمیز بود.',
            'token' => $result['token'],
            'user' => new UserResource($result['user']),
        ]);
    }

    /**
     * تأیید کد دومرحله‌ای
     */
    public function verifyTwoFactor(Request $request): JsonResponse
    {
        $data = $request->validate([
            'user_id' => 'required|integer',
            'code' => 'required|string|size:6',
        ], [
            'user_id.required' => 'شناسه کاربر الزامی است.',
            'code.required' => 'وارد کردن کد تأیید الزامی است.',
            'code.size' => 'کد تأیید باید ۶ رقم باشد.',
        ]);

        $result = $this->authService->verifyTwoFactor(
            (int) $data['user_id'],
            $data['code'],
            $request->ip()
        );

        return response()->json([
            'message' => 'ورود موفقیت‌آمیز بود.',
            'token' => $result['token'],
            'user' => new UserResource($result['user']),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $this->authService->logout($request->user());

        return response()->json([
            'message' => 'خروج موفقیت‌آمیز بود.',
        ]);
    }

    public function me(Request $request): UserResource
    {
        return new UserResource(
            $this->authService->me($request->user())
        );
    }

    /**
     * فعال/غیرفعال کردن ورود دومرحله‌ای برای کاربر فعلی
     */
    public function toggleTwoFactor(Request $request): JsonResponse
    {
        $result = $this->authService->toggleTwoFactor($request->user());

        return response()->json([
            'message' => $result['two_factor_enabled']
                ? 'ورود دومرحله‌ای فعال شد.'
                : 'ورود دومرحله‌ای غیرفعال شد.',
            ...$result,
        ]);
    }

    /**
     * فهرست نشست‌های فعال کاربر
     */
    public function sessions(Request $request): JsonResponse
    {
        return response()->json([
            'data' => $this->authService->sessions($request->user()),
        ]);
    }

    /**
     * لغو یک نشست خاص
     */
    public function revokeSession(Request $request, int $tokenId): JsonResponse
    {
        $this->authService->revokeSession($request->user(), $tokenId);

        return response()->json([
            'message' => 'نشست با موفقیت لغو شد.',
        ]);
    }

    /**
     * لغو همه نشست‌ها به‌جز نشست فعلی
     */
    public function revokeOtherSessions(Request $request): JsonResponse
    {
        $this->authService->revokeOtherSessions($request->user());

        return response()->json([
            'message' => 'همه نشست‌های دیگر لغو شدند.',
        ]);
    }
}
