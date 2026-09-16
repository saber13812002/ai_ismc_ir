"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const core_1 = require("@nestjs/core");
const config_1 = require("@nestjs/config");
const app_module_1 = require("./app.module");
const view_exception_filter_1 = require("./common/view-exception.filter");
const security_headers_middleware_1 = require("./common/security-headers.middleware");
async function bootstrap() {
    const app = await core_1.NestFactory.create(app_module_1.AppModule);
    const config = app.get(config_1.ConfigService);
    const allowedOrigins = (config.get('frontendUrl') || 'http://localhost:3002')
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean);
    app.enableCors({
        origin: allowedOrigins,
        methods: ['GET', 'HEAD', 'POST', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
        credentials: false,
        maxAge: 86400,
    });
    app.use(new security_headers_middleware_1.SecurityHeadersMiddleware().use.bind(new security_headers_middleware_1.SecurityHeadersMiddleware()));
    const port = config.get('port') || 3001;
    app.useGlobalFilters(new view_exception_filter_1.ViewExceptionFilter());
    await app.listen(port, '0.0.0.0');
    console.log(`🚀 Headless API روی پورت ${port} اجرا شد`);
}
void bootstrap();
//# sourceMappingURL=main.js.map