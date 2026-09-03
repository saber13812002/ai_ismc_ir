import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

/**
 * هدرهای امنیتی HTTP برای سایت عمومی.
 */
@Injectable()
export class SecurityHeadersMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    // HSTS — اجبار HTTPS (فقط در production)
    if (req.secure) {
      res.setHeader(
        'Strict-Transport-Security',
        'max-age=31536000; includeSubDomains; preload',
      );
    }

    // X-Content-Type-Options — جلوگیری از MIME sniffing
    res.setHeader('X-Content-Type-Options', 'nosniff');

    // X-Frame-Options — جلوگیری از Clickjacking
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');

    // X-XSS-Protection — فیلتر XSS مرورگرهای قدیمی
    res.setHeader('X-XSS-Protection', '1; mode=block');

    // Referrer Policy
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

    // Permissions Policy
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=(), payment=()',
    );

    // Content Security Policy
    let apiOrigin = '';
    try {
      apiOrigin = new URL(process.env.PUBLIC_API_URL || 'http://localhost:8000/api').origin;
    } catch {
      apiOrigin = 'http://localhost:8000';
    }

    const csp = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net https://www.google.com https://www.gstatic.com",
      "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://fonts.googleapis.com",
      "font-src 'self' https://cdn.jsdelivr.net https://fonts.gstatic.com",
      "img-src 'self' data: blob: https: http:",
      "media-src 'self' https: http:",
      `connect-src 'self' ${apiOrigin} https://www.google.com`,
      "frame-src https://www.youtube.com https://player.vimeo.com https://www.google.com",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'self'",
    ].join('; ');

    res.setHeader('Content-Security-Policy', csp);

    next();
  }
}
