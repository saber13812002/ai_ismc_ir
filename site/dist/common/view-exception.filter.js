"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ViewExceptionFilter = void 0;
const common_1 = require("@nestjs/common");
let ViewExceptionFilter = class ViewExceptionFilter {
    logger = new common_1.Logger('ExceptionFilter');
    catch(exception, host) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse();
        const request = ctx.getRequest();
        const status = exception instanceof common_1.HttpException
            ? exception.getStatus()
            : common_1.HttpStatus.INTERNAL_SERVER_ERROR;
        const theme = (request.cookies && request.cookies.theme === 'dark') ||
            (request.cookies && request.cookies.theme === 'light')
            ? request.cookies.theme
            : 'light';
        const accept = request.headers.accept || '';
        const wantsJson = request.path.startsWith('/api') ||
            (accept && !accept.includes('text/html') && !accept.includes('*/*'));
        if (wantsJson) {
            const jsonMessage = status === 404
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
            seo: status === 404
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
        this.logger.error(`خطای ${status} در ${request.method} ${request.url}`, exception instanceof Error ? exception.stack : String(exception));
        response.status(status >= 500 ? 500 : status).render('error', {
            ...base,
            message: status >= 500
                ? 'خطایی در سرور رخ داده است. لطفاً دوباره تلاش کنید.'
                : 'درخواست شما قابل انجام نیست.',
        });
    }
};
exports.ViewExceptionFilter = ViewExceptionFilter;
exports.ViewExceptionFilter = ViewExceptionFilter = __decorate([
    (0, common_1.Catch)()
], ViewExceptionFilter);
//# sourceMappingURL=view-exception.filter.js.map