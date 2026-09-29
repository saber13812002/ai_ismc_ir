<?php

use App\Exceptions\ApiException;
use App\Services\FailureLoggerService;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException as LaravelValidationException;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withProviders([
        \App\Providers\RepositoryServiceProvider::class,
    ])
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // توجه: statefulApi() حذف شده است —
        // فرانت‌اند (Next.js) با توکن Bearer کار می‌کند، نه با کوکی SPA.
        // فعال‌بودن statefulApi باعث می‌شد درخواست‌های دارای Origin از
        // دامنه‌های SANCTUM_STATEFUL_DOMAINS با session/cookie پردازش شوند
        // و خطاهای 419 (CSRF) یا 500 بدهند.
        $middleware->alias([
            'role' => \App\Http\Middleware\CheckRole::class,
            // استیک API فقط JSON دارد؛ middleware احراز هویت باید 401 بدهد نه
            // ریدایرکت به route('login') که در این پروژه وجود ندارد (500 می‌دهد).
            'auth' => \App\Http\Middleware\EnsureAuthenticatedJson::class,
        ]);

        // هدرهای امنیتی روی همه درخواست‌ها
        $middleware->append(\App\Http\Middleware\SecurityHeaders::class);

        // اعمال محدودیت نرخ پیش‌فرض (throttle:api) روی کل گروه api
        // نرخ آن در AppServiceProvider با نام «api» تعریف شده است.
        $middleware->throttleApi('api');
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // احراز هویت ناموفق در API → 401 JSON (نه 500 و نه ریدایرکت)
        $exceptions->renderable(function (\Illuminate\Auth\AuthenticationException $e, Request $request) {
            if ($request->is('api/*') || $request->expectsJson()) {
                return response()->json([
                    'message' => 'برای دسترسی به این منبع ابتدا وارد شوید.',
                ], 401);
            }
        });

        // Custom API exceptions render their own response
        $exceptions->renderable(function (ApiException $e, Request $request) {
            if ($request->is('api/*') || $request->expectsJson()) {
                return $e->render();
            }
        });

        // Laravel validation exceptions → JSON in API
        $exceptions->renderable(function (LaravelValidationException $e, Request $request) {
            if ($request->is('api/*') || $request->expectsJson()) {
                return response()->json([
                    'message' => 'اطلاعات وارد شده نامعتبر است.',
                    'errors' => $e->errors(),
                ], 422);
            }
        });

        // 404 → generic message in API (hides internal details)
        $exceptions->renderable(function (NotFoundHttpException $e, Request $request) {
            if ($request->is('api/*') || $request->expectsJson()) {
                return response()->json([
                    'message' => 'مورد مورد نظر یافت نشد.',
                ], 404);
            }
        });

        // محدودیت نرخ درخواست → پیغام فارسی + زمان انتظار برای نمایش در فرانت
        $exceptions->renderable(function (ThrottleRequestsException $e, Request $request) {
            if ($request->is('api/*') || $request->expectsJson()) {
                $seconds = $e->getHeaders()['Retry-After'] ?? 60;

                return response()->json([
                    'message' => 'تعداد درخواست‌ها بیش از حد مجاز است. لطفاً کمی بعد تلاش کنید.',
                    'retry_after' => (int) $seconds,
                ], 429);
            }
        });

        // Symfony HttpException (e.g. 403) → generic message in API
        $exceptions->renderable(function (HttpException $e, Request $request) {
            if ($request->is('api/*') || $request->expectsJson()) {
                // لاگ 401های مکرر (احراز هویت ناموفق از middleware)
                if ($e->getStatusCode() === 401 && $request->bearerToken()) {
                    Log::warning('Unauthorized API access attempt', [
                        'ip' => $request->ip(),
                        'path' => $request->path(),
                        'method' => $request->method(),
                    ]);
                }

                return response()->json([
                    'message' => match ($e->getStatusCode()) {
                        403 => 'شما اجازه انجام این عملیات را ندارید.',
                        401 => 'احراز هویت ناموفق بود.',
                        405 => 'متد HTTP مجاز نیست.',
                        429 => 'تعداد درخواست‌ها بیش از حد مجاز است.',
                        default => 'خطایی رخ داده است.',
                    },
                ], $e->getStatusCode());
            }
        });

        // Catch-all: hide ALL internal errors from API users
        $exceptions->renderable(function (\Throwable $e, Request $request) {
            if ($request->is('api/*') || $request->expectsJson()) {
                $status = method_exists($e, 'getStatusCode') ? $e->getStatusCode() : 500;

                if ($status >= 500) {
                    return response()->json([
                        'message' => 'خطای سرور رخ داده است. لطفاً بعداً تلاش کنید.',
                    ], 500);
                }
            }
        });
    })->create();
