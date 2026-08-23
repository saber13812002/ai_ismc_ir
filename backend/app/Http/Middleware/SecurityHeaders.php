<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * هدرهای امنیتی HTTP برای محافظت از برنامه در برابر حملات رایج.
 */
class SecurityHeaders
{
    public function handle(Request $request, Closure $next): Response
    {
        /** @var Response $response */
        $response = $next($request);

        // HSTS — اجبار استفاده از HTTPS (فقط در production)
        if ($request->secure()) {
            $response->headers->set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
        }

        // X-Content-Type-Options — جلوگیری از MIME sniffing
        $response->headers->set('X-Content-Type-Options', 'nosniff');

        // X-Frame-Options — جلوگیری از Clickjacking
        $response->headers->set('X-Frame-Options', 'DENY');

        // X-XSS-Protection — فیلتر XSS مرورگرهای قدیمی
        $response->headers->set('X-XSS-Protection', '1; mode=block');

        // Referrer Policy — کنترل ارسال referrer
        $response->headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');

        // Permissions Policy — غیرفعال کردن قابلیت‌های غیرضروری مرورگر
        $response->headers->set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');

        // Content Security Policy — CSP
        $this->setContentSecurityPolicy($response, $request);

        return $response;
    }

    /**
     * تنظیم Content Security Policy بر اساس نوع درخواست
     */
    private function setContentSecurityPolicy(Response $response, Request $request): void
    {
        $isApi = $request->is('api/*') || $request->expectsJson();

        if ($isApi) {
            // CSP ساده‌تر برای API
            $csp = "default-src 'none'; frame-ancestors 'none'";
        } else {
            // CSP کامل برای صفحات وب
            $csp = implode('; ', [
                "default-src 'self'",
                "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net https://www.google.com https://www.gstatic.com",
                "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://fonts.googleapis.com",
                "font-src 'self' https://cdn.jsdelivr.net https://fonts.gstatic.com",
                "img-src 'self' data: blob: https: http:",
                "media-src 'self' https: http:",
                "connect-src 'self' https://www.google.com",
                "frame-src https://www.youtube.com https://player.vimeo.com https://www.google.com",
                "object-src 'none'",
                "base-uri 'self'",
                "form-action 'self'",
                "frame-ancestors 'none'",
            ]);
        }

        $response->headers->set('Content-Security-Policy', $csp);
    }
}
