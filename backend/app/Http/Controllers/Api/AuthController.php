<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Resources\UserResource;
use App\Exceptions\UnauthorizedException;
use App\Models\CommentLike;
use App\Models\User;
use App\Services\AuthService;
use App\Services\FailureLoggerService;
use App\Services\IpBlockerService;
use App\Services\RecaptchaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function __construct(
        private AuthService $authService,
        private RecaptchaService $recaptchaService,
        private IpBlockerService $ipBlockerService,
        private FailureLoggerService $failureLoggerService
    ) {}

    public function login(LoginRequest $request): JsonResponse
    {
        $ip = $request->ip();

        // بررسی مسدودیت IP
        if ($this->ipBlockerService->isBlocked($ip)) {
            $remaining = $this->ipBlockerService->getBlockRemaining($ip);
            $minutes = ceil($remaining / 60);

            return response()->json([
                'message' => "دسترسی شما موقتاً مسدود شده است. لطفاً {$minutes} دقیقه دیگر تلاش کنید.",
                'blocked' => true,
                'retry_after' => $remaining,
            ], 429);
        }

        // بررسی گوگل reCAPTCHA (در صورت فعال بودن)
        $this->recaptchaService->verify(
            $request->input('captcha_token'),
            $ip
        );

        // بررسی مستقیم credentials برای ثبت شکست قبل از exception
        $user = User::where('username', $request->identifier)
            ->orWhere('email', $request->identifier)
            ->orWhere('phone', $request->identifier)
            ->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            // ثبت لاگ شکست
            $this->failureLoggerService->recordFailure($ip, $request->identifier, 'invalid_credentials');

            // شکست لاگین — ثبت و بررسی مسدودیت
            $blockResult = $this->ipBlockerService->recordFailure($ip);

            if ($blockResult['blocked']) {
                return response()->json([
                    'message' => "دسترسی شما به دلیل {$blockResult['block_duration']} بار تلاش ناموفق، به مدت {$blockResult['block_duration']} دقیقه مسدود شد.",
                    'blocked' => true,
                    'retry_after' => $blockResult['block_duration'] * 60,
                ], 429);
            }

            $remaining = $blockResult['attempts_remaining'];
            $warning = $remaining <= 2
                ? " ⚠️ فقط {$remaining} تلاش دیگر قبل از مسدودیت باقی مانده."
                : '';

            throw new UnauthorizedException('شناسه یا رمز عبور اشتباه است.' . $warning);
        }

        // credential صحیح — حالا کل flow (شامل بررسی 2FA) رو اجرا کن
        $result = $this->authService->login(
            $request->identifier,
            $request->password,
            $ip
        );

        // ورود موفق — پاک کردن شمارنده شکست
        $this->ipBlockerService->recordSuccess($ip);

        if (!empty($result['requires_two_factor'])) {
            return response()->json([
                'message' => 'کد تأیید را از Google Authenticator وارد کنید.',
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
     * وضعیت ورود دومرحله‌ای (شامل سکرت در انتظار تأیید برای نمایش QR)
     */
    public function twoFactorStatus(Request $request): JsonResponse
    {
        return response()->json([
            'data' => $this->authService->twoFactorStatus($request->user()),
        ]);
    }

    /**
     * مرحله ۱ فعال‌سازی: تولید سکرت و آدرس QR
     */
    public function enableTwoFactor(Request $request): JsonResponse
    {
        $result = $this->authService->enableTwoFactor($request->user());

        return response()->json([
            'message' => 'کد QR را با Google Authenticator اسکن کنید و کد تأیید را وارد کنید.',
            ...$result,
        ]);
    }

    /**
     * مرحله ۲ فعال‌سازی: تأیید اولین کد TOTP
     */
    public function confirmTwoFactor(Request $request): JsonResponse
    {
        $data = $request->validate([
            'code' => 'required|string|size:6',
        ], [
            'code.required' => 'وارد کردن کد تأیید الزامی است.',
            'code.size' => 'کد تأیید باید ۶ رقم باشد.',
        ]);

        $this->authService->confirmTwoFactor($request->user(), $data['code']);

        return response()->json([
            'message' => 'ورود دومرحله‌ای فعال شد.',
            'two_factor_enabled' => true,
        ]);
    }

    /**
     * غیرفعال‌سازی: تأیید کد فعلی و حذف سکرت
     */
    public function disableTwoFactor(Request $request): JsonResponse
    {
        $data = $request->validate([
            'code' => 'required|string|size:6',
        ], [
            'code.required' => 'وارد کردن کد تأیید الزامی است.',
            'code.size' => 'کد تأیید باید ۶ رقم باشد.',
        ]);

        $this->authService->disableTwoFactor($request->user(), $data['code']);

        return response()->json([
            'message' => 'ورود دومرحله‌ای غیرفعال شد.',
            'two_factor_enabled' => false,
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

    /**
     * تغییر رمز عبور
     */
    public function changePassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'current_password' => 'required|string',
            'password' => 'required|string|min:8|confirmed',
        ], [
            'current_password.required' => 'وارد کردن رمز عبور فعلی الزامی است.',
            'password.required' => 'وارد کردن رمز عبور جدید الزامی است.',
            'password.min' => 'رمز عبور جدید باید حداقل ۸ کاراکتر باشد.',
            'password.confirmed' => 'تأیید رمز عبور مطابقت ندارد.',
        ]);

        $user = $request->user();

        // بررسی رمز عبور فعلی
        if (!Hash::check($data['current_password'], $user->password)) {
            return response()->json([
                'message' => 'رمز عبور فعلی اشتباه است.',
            ], 422);
        }

        // بروزرسانی رمز عبور
        $user->update([
            'password' => Hash::make($data['password']),
        ]);

        return response()->json([
            'message' => 'رمز عبور با موفقیت تغییر کرد.',
        ]);
    }

    /**
     * بروزرسانی پروفایل کاربر (نام نمایشی و شماره موبایل)
     *
     * شماره موبایل برای فلوِ اطلاع‌رسانی انتشار خدمات استفاده می‌شود.
     * در این مرحله تأیید OTP پیاده‌سازی نشده است — اتصال OTP
     * به‌عنوان فاز بعدی در مستندات آمده است.
     */
    public function updateProfile(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'nullable|string|min:2|max:60',
            'phone' => ['nullable', 'string', 'max:20', 'regex:/^(\+98|0)?9\d{9}$/u'],
        ], [
            'name.min' => 'نام باید حداقل ۲ کاراکتر باشد.',
            'name.max' => 'نام نباید بیشتر از ۶۰ کاراکتر باشد.',
            'phone.regex' => 'شماره موبایل معتبر نیست. نمونه: 09123456789',
        ]);

        $user = $request->user();

        // اگر هیچ فیلدی ارسال نشده باشد خطا برگردان
        if (!array_key_exists('name', $validated) && !array_key_exists('phone', $validated)) {
            return response()->json([
                'message' => 'هیچ فیلدی برای بروزرسانی ارسال نشده است.',
            ], 422);
        }

        if (array_key_exists('name', $validated) && $validated['name'] !== null) {
            $user->name = $validated['name'];
        }

        if (array_key_exists('phone', $validated)) {
            $user->phone = $validated['phone'] ?: null;
        }

        $user->save();

        return response()->json([
            'message' => 'پروفایل با موفقیت بروزرسانی شد.',
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'avatar' => $user->avatar,
            ],
        ]);
    }

    /**
     * دریافت پروفایل کاربر فعلی
     */
    public function profile(Request $request): JsonResponse
    {
        $user = $request->user()->load('roles');
        
        return response()->json([
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'avatar' => $user->avatar,
                'roles' => $user->roles->pluck('name'),
                'created_at' => $user->created_at,
            ],
        ]);
    }

    /**
     * دریافت کامنت‌های لایک شده توسط کاربر
     */
    public function userLikes(Request $request): JsonResponse
    {
        $user = $request->user();
        
        $likedComments = CommentLike::where('user_id', $user->id)
            ->with(['comment' => function ($query) {
                $query->with(['user', 'content']);
            }])
            ->orderByDesc('created_at')
            ->paginate(20);

        $data = $likedComments->getCollection()->map(function ($like) {
            $comment = $like->comment;
            return [
                'id' => $comment->id,
                'body' => $comment->body,
                'name' => $comment->name,
                'content' => $comment->content ? [
                    'id' => $comment->content->id,
                    'title' => $comment->content->title,
                    'slug' => $comment->content->slug,
                ] : null,
                'liked_at' => $like->created_at,
            ];
        });

        return response()->json([
            'data' => $data,
            'meta' => [
                'current_page' => $likedComments->currentPage(),
                'per_page' => $likedComments->perPage(),
                'total' => $likedComments->total(),
                'last_page' => $likedComments->lastPage(),
            ],
        ]);
    }
}
