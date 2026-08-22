<?php

namespace App\Services;

use App\Exceptions\UnauthorizedException;
use App\Models\User;
use App\Repositories\Contracts\UserRepositoryInterface;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;

class AuthService
{
    public function __construct(
        private UserRepositoryInterface $userRepository
    ) {}

    /**
     * مرحله اول ورود: بررسی شناسه (ایمیل/نام کاربری/تلفن) و رمز عبور.
     * اگر ورود دومرحله‌ای فعال باشد، کد تولید و «نیاز به کد» برمی‌گردد.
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

        // ورود دومرحله‌ای
        if ($user->two_factor_enabled) {
            $this->generateTwoFactorCode($user);

            return [
                'requires_two_factor' => true,
                'two_factor_user_id' => $user->id,
            ];
        }

        return $this->completeLogin($user, $ip);
    }

    /**
     * مرحله دوم: تأیید کد دومرحله‌ای و صدور توکن
     */
    public function verifyTwoFactor(int $userId, string $code, ?string $ip = null): array
    {
        $user = $this->userRepository->find($userId);

        if (!$user || !$user->two_factor_enabled) {
            throw new UnauthorizedException('درخواست نامعتبر است.');
        }

        if (
            !$user->two_factor_code ||
            !$user->two_factor_expires_at ||
            $user->two_factor_expires_at->isPast() ||
            !hash_equals((string) $user->two_factor_code, (string) $code)
        ) {
            throw new UnauthorizedException('کد تأیید نامعتبر یا منقضی شده است.');
        }

        // پاک‌سازی کد مصرف‌شده
        $user->update([
            'two_factor_code' => null,
            'two_factor_expires_at' => null,
        ]);

        return $this->completeLogin($user, $ip);
    }

    /**
     * فعال/غیرفعال کردن ورود دومرحله‌ای برای کاربر فعلی
     */
    public function toggleTwoFactor(User $user): array
    {
        $enabled = !$user->two_factor_enabled;

        $user->update([
            'two_factor_enabled' => $enabled,
            'two_factor_code' => null,
            'two_factor_expires_at' => null,
        ]);

        return [
            'two_factor_enabled' => $enabled,
        ];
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
     * تولید و «ارسال» کد دومرحله‌ای
     * (در این پیاده‌سازی کد از طریق ایمیل ارسال می‌شود؛ برای محیط توسعه
     * در لاگ ثبت می‌شود تا قابل آزمایش باشد.)
     */
    private function generateTwoFactorCode(User $user): void
    {
        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

        $user->update([
            'two_factor_code' => $code,
            'two_factor_expires_at' => now()->addMinutes(10),
        ]);

        // TODO: ارسال ایمیل واقعی در محیط production
        Log::info("کد دومرحله‌ای کاربر {$user->email}: {$code}");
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
