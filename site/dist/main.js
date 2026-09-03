"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const core_1 = require("@nestjs/core");
const config_1 = require("@nestjs/config");
const path_1 = require("path");
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const app_module_1 = require("./app.module");
const view_exception_filter_1 = require("./common/view-exception.filter");
const security_headers_middleware_1 = require("./common/security-headers.middleware");
async function bootstrap() {
    const app = await core_1.NestFactory.create(app_module_1.AppModule);
    const config = app.get(config_1.ConfigService);
    app.use((0, cookie_parser_1.default)());
    app.use(new security_headers_middleware_1.SecurityHeadersMiddleware().use.bind(new security_headers_middleware_1.SecurityHeadersMiddleware()));
    app.setBaseViewsDir((0, path_1.join)(__dirname, '..', 'views'));
    app.setViewEngine('ejs');
    app.useStaticAssets((0, path_1.join)(__dirname, '..', 'public'));
    const port = config.get('port') || 3001;
    app.useGlobalFilters(new view_exception_filter_1.ViewExceptionFilter());
    await app.listen(port, '0.0.0.0');
    console.log(`🚀 سایت عمومی روی پورت ${port} اجرا شد`);
}
bootstrap();
//# sourceMappingURL=main.js.map