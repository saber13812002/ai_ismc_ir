import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

/**
 * فیلتر سراسری خطا — خطاها را به‌جای JSON خام، با صفحه فارسی زیبا نمایش می‌دهد.
 * - درخواست‌های مرورگر (HTML) → صفحه ۴۰۴ / ۵۰۰ فارسی
 * - درخواست‌های API / XHR → JSON (برای پنل‌های فرانت‌اند)
 */
@Catch()
export class ViewExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const theme =
      (request.cookies && request.cookies.theme === 'dark') ||
      (request.cookies && request.cookies.theme === 'light')
        ? request.cookies.theme
        : 'light';

    // درخواست JSON/API — همان JSON را با پیام فارسی برگردان
    const accept = request.headers.accept || '';
    const wantsJson =
      request.path.startsWith('/api') ||
      (accept && !accept.includes('text/html') && !accept.includes('*/*'));

    if (wantsJson) {
      const jsonMessage =
        status === 404
          ? 'صفحه مورد نظر یافت نشد'
          : status === 429
            ? 'تعداد درخواست‌ها بیش از حد مجاز است'
            : 'خطای داخلی سرور';
      response.status(status).json({
        message: jsonMessage,
        statusCode: status,
      });
      return;
    }

    const base = {
      settings: undefined,
      menus: undefined,
      adminUrl: undefined,
      theme,
      seo:
        status === 404
          ? '<title>صفحه یافت نشد</title>'
          : '<title>خطا</title>',
    };

    if (status === 404) {
      response.status(404).render('404', base);
      return;
    }

    if (status === 429) {
      response.status(429).render('error', {
        ...base,
        message: 'تعداد درخواست‌ها بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید.',
      });
      return;
    }

    // خطای ۵xx یا سایر خطاها
    this.logger.error(
      `خطای ${status} در ${request.method} ${request.url}`,
      exception instanceof Error ? exception.stack : String(exception),
    );

    response.status(status >= 500 ? 500 : status).render('error', {
      ...base,
      message:
        status >= 500
          ? 'خطایی در سرور رخ داده است. لطفاً دوباره تلاش کنید.'
          : 'درخواست شما قابل انجام نیست.',
    });
  }
}
