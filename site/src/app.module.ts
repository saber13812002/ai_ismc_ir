import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';
import { ThrottlerModule } from '@nestjs/throttler';
import configuration from './config/configuration';
import { ApiService } from './services/api.service';
import { SeoService } from './services/seo.service';
import { SiteController } from './controllers/site.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ load: [configuration] }),
    HttpModule,
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),
  ],
  controllers: [SiteController],
  providers: [ApiService, SeoService],
})
export class AppModule {}
