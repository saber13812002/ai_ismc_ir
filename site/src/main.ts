import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { ViewExceptionFilter } from './common/view-exception.filter';
import { SecurityHeadersMiddleware } from './common/security-headers.middleware';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);

  const allowedOrigins = (
    config.get<string>('frontendUrl') || 'http://localhost:3002'
  )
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

  // هدرهای امنیتی
  app.use(
    new SecurityHeadersMiddleware().use.bind(new SecurityHeadersMiddleware()),
  );

  const port = config.get<number>('port') || 3001;

  // فیلتر سراسری خطا — پاسخ‌های JSON فارسی برای کلاینت‌ها
  app.useGlobalFilters(new ViewExceptionFilter());

  await app.listen(port, '0.0.0.0');
  console.log(`🚀 Headless API روی پورت ${port} اجرا شد`);
}
void bootstrap();
