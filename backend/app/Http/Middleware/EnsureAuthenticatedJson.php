<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Auth\Middleware\Authenticate as BaseAuthenticate;
use Illuminate\Http\Request;

/**
 * جایگزین میان‌افزار `auth` برای استیک API که فقط JSON دارد.
 *
 * در Laravel 12، callback پیش‌فرض `redirectGuestsTo(fn () => route('login'))`
 * در ApplicationBuilder ثبت می‌شود. وقتی احراز هویت ناموفق می‌شود و درخواست
 * `expectsJson()` نمی‌دهد (یا حتی می‌دهد ولی ریدایرکت از جای دیگری حل می‌شود)،
 * فراخوانی `route('login')` به RouteNotFoundException می‌خورد چون این پروژه
 * مدلی بدون UI وب است و هیچ روتی با نام 'login' ندارد — نتیجه: 500 «خطای
 * سرور» به‌جای 401.
 *
 * با null برگرداندن، AuthenticationException بدون redirect_url ساخته می‌شود
 * و رندر JSON (401) در bootstrap/app.php پاسخ را برمی‌گرداند.
 */
class EnsureAuthenticatedJson extends BaseAuthenticate
{
    protected function redirectTo(Request $request): ?string
    {
        return null;
    }
}
