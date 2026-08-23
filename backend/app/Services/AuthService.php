<?php

namespace App\Services;

use App\Exceptions\UnauthorizedException;
use App\Models\User;
use App\Repositories\Contracts\UserRepositoryInterface;
use Illuminate\Support\Facades\Hash;

class AuthService
{
    public function __construct(
        private UserRepositoryInterface $userRepository,
        private TotpService $totpService
    ) {}

    /**
     * مرحله اول ورود: بررسی شناسه (ایمیل/نام کاربری/تلفن) و رمز عبور.
     * اگر ورود دومرحله‌ای (Google Authenticator) فعال باشد، «نیاز به کد» برمی‌گردد.
     */
    public function login(string $identifier, string $password, ?string $ip = null): array
    {
        $user = $this->userRepository->findByIdentifier($identifier);

        if (!$user || !Hash::check($password, $user->password)) {
            throw new UnauthorizedException('شناسه یا رمز عبور اشتباه است.');
        }

        if (!$user->isActive()) {
            throw new UnauthorizedException('حساب کاربری شما غیرفعال است.');
        }

        // ورود دومرحله‌ای با کد Google Authenticator
        // (اگر سکرت ست نشده باشد — مثلاً کاربر قدیمی — ورود بدون کد ادامه می‌یابد)
        if ($user->two_factor_enabled && $user->two_factor_secret) {
            return [
                'requires_two_factor' => true,
                'two_factor_user_id' => $user->id,
            ];
        }

        return $this->completeLogin($user, $ip);
    }

    /**
     * مرحله دوم: تأیید کد TOTP و صدور توکن
     */
    public function verifyTwoFactor(int $userId, string $code, ?string $ip = null): array
    {
        $user = $this->userRepository->find($userId);

        if (!$user || !$user->two_factor_enabled || !$user->two_factor_secret) {
            throw new UnauthorizedException('درخواست نامعتبر است.');
        }

        if (!$this->totpService->verify($user->two_factor_secret, $code)) {
            throw new UnauthorizedException('کد تأیید نامعتبر یا منقضی شده است.');
        }

        return $this->completeLogin($user, $ip);
    }

    /**
     * مرحله ۱ فعال‌سازی: تولید سکرت و آدرس QR (بدون فعال شدن تا تأیید کد)
     */
    public function enableTwoFactor(User $user): array
    {
        $secret = $this->totpService->generateSecret();

        $user->update([
            'two_factor_secret' => $secret,
            'two_factor_enabled' => false,
            'two_factor_confirmed_at' => null,
            'two_factor_code' => null,
            'two_factor_expires_at' => null,
        ]);

        return [
            'secret' => $secret,
            'otp_url' => $this->totpService->otpUrl($secret, $user->email ?: $user->username ?: (string) $user->id),
        ];
    }

    /**
     * مرحله ۲ فعال‌سازی: تأیید اولین کد TOTP و فعال کردن
     */
    public function confirmTwoFactor(User $user, string $code): bool
    {
        if (!$user->two_factor_secret) {
            throw new UnauthorizedException('ابتدا فرایند فعال‌سازی را شروع کنید.');
        }

        if (!$this->totpService->verify($user->two_factor_secret, $code)) {
            throw new UnauthorizedException('کد تأیید نامعتبر است.');
        }

        $user->update([
            'two_factor_enabled' => true,
            'two_factor_confirmed_at' => now(),
        ]);

        return true;
    }

    /**
     * غیرفعال‌سازی: تأیید کد فعلی و پاک‌سازی سکرت
     */
    public function disableTwoFactor(User $user, string $code): bool
    {
        if (!$user->two_factor_secret) {
            throw new UnauthorizedException('ورود دومرحله‌ای فعال نیست.');
        }

        if (!$this->totpService->verify($user->two_factor_secret, $code)) {
            throw new UnauthorizedException('کد تأیید نامعتبر است.');
        }

        $user->update([
            'two_factor_enabled' => false,
            'two_factor_secret' => null,
            'two_factor_confirmed_at' => null,
        ]);

        return true;
    }

    /**
     * وضعیت فعلی ورود دومرحله‌ای + سکرت در انتظار تأیید (برای نمایش QR)
     */
    public function twoFactorStatus(User $user): array
    {
        $status = [
            'enabled' => (bool) $user->two_factor_enabled,
        ];

        // اگر فعال‌سازی شروع شده ولی هنوز تأیید نشده → سکرت و QR را برگردان
        if (!$user->two_factor_enabled && $user->two_factor_secret) {
            $status['pending_secret'] = $user->two_factor_secret;
            $status['otp_url'] = $this->totpService->otpUrl(
                $user->two_factor_secret,
                $user->email ?: $user->username ?: (string) $user->id
            );
        }

        return $status;
    }

    /**
     * صدور توکن و ثبت آخرین ورود
     */
    private function completeLogin(User $user, ?string $ip = null): array
    {
        $token = $user->createToken('auth-token', ['*'], now()->addDays(7))->plainTextToken;

        $user->update([
            'last_login_at' => now(),
            'last_login_ip' => $ip,
        ]);

        return [
            'token' => $token,
            'user' => $user->fresh()->load('roles'),
        ];
    }

    /**
     * نشست‌های فعال (توکن‌های Sanctum) کاربر
     */
    public function sessions(User $user): array
    {
        $currentId = $user->currentAccessToken()?->id;

        return $user->tokens()
            ->orderByDesc('last_used_at')
            ->orderByDesc('created_at')
            ->get()
            ->map(function ($token) use ($currentId) {
                return [
                    'id' => $token->id,
                    'name' => $token->name,
                    'created_at' => $token->created_at?->toIso8601String(),
                    'last_used_at' => $token->last_used_at?->toIso8601String(),
                    'is_current' => $token->id === $currentId,
                ];
            })
            ->values()
            ->all();
    }

    /**
     * لغو یک نشست (حذف توکن)
     */
    public function revokeSession(User $user, int $tokenId): void
    {
        $user->tokens()->where('id', $tokenId)->delete();
    }

    /**
     * لغو همه نشست‌ها به‌جز نشست فعلی
     */
    public function revokeOtherSessions(User $user): void
    {
        $currentId = $user->currentAccessToken()?->id;

        $user->tokens()
            ->when($currentId, fn($q) => $q->where('id', '!=', $currentId))
            ->delete();
    }

    public function logout($user): void
    {
        $user->currentAccessToken()?->delete();
    }

    public function me($user)
    {
        return $user->load('roles');
    }
}
