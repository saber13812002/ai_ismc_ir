import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import { join } from 'path';
import * as ejs from 'ejs';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { ViewExceptionFilter } from './common/view-exception.filter';
import { SecurityHeadersMiddleware } from './common/security-headers.middleware';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);

  // پارس کوکی‌ها (برای ذخیره تم شب/روز کاربر)
  app.use(cookieParser());

  // هدرهای امنیتی
  app.use(new SecurityHeadersMiddleware().use.bind(new SecurityHeadersMiddleware()));

  // تنظیم موتور قالب EJS
  app.setBaseViewsDir(join(__dirname, '..', 'views'));
  app.setViewEngine('ejs');

  // تنظیمات RTL
  app.useStaticAssets(join(__dirname, '..', 'public'));

  const port = config.get<number>('port') || 3001;

  // فیلتر سراسری خطا — نمایش صفحات فارسی به‌جای JSON خام
  app.useGlobalFilters(new ViewExceptionFilter());

  await app.listen(port);
  console.log(`🚀 سایت عمومی روی پورت ${port} اجرا شد`);
}
bootstrap();
