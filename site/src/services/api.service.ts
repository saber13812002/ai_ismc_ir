import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class ApiService {
  private readonly logger = new Logger(ApiService.name);
  private readonly baseUrl: string;

  constructor(
    private httpService: HttpService,
    private configService: ConfigService,
  ) {
    this.baseUrl = this.configService.get<string>('backendApiUrl')!;
  }

  // محتواهای منتشر شده با صفحه‌بندی و فیلتر
  async getPublishedContents(params: Record<string, any> = {}) {
    const res = await firstValueFrom(
      this.httpService.get(`${this.baseUrl}/public/contents`, { params }),
    );
    return res.data;
  }

  // یک محتوا با slug
  async getPublishedContent(slug: string) {
    const res = await firstValueFrom(
      this.httpService.get(`${this.baseUrl}/public/contents/${slug}`),
    );
    return res.data.data ?? res.data;
  }

  // ثبت بازدید
  async trackView(slug: string) {
    try {
      await firstValueFrom(
        this.httpService.post(`${this.baseUrl}/public/contents/${slug}/view`),
      );
    } catch (e) {
      this.logger.warn(`خطا در ثبت بازدید: ${slug}`);
    }
  }

  // تنظیمات سایت
  async getSettings() {
    const res = await firstValueFrom(
      this.httpService.get(`${this.baseUrl}/public/settings`),
    );
    return res.data.data ?? res.data;
  }

  // منوها
  async getMenus(location = 'main') {
    const res = await firstValueFrom(
      this.httpService.get(`${this.baseUrl}/public/menus`, { params: { location } }),
    );
    return res.data.data ?? res.data;
  }

  // دسته‌بندی‌ها (برای فیلتر صفحه اصلی)
  async getCategories() {
    const res = await firstValueFrom(
      this.httpService.get(`${this.baseUrl}/categories`, { params: { per_page: 100 } }),
    );
    return res.data.data ?? res.data;
  }

  // همه دسته‌بندی‌ها با تعداد محتوا (برای صفحه آرشیو)
  async getAllCategories() {
    const res = await firstValueFrom(
      this.httpService.get(`${this.baseUrl}/public/categories`),
    );
    return res.data.data ?? res.data;
  }

  // کلیدواژه‌ها (برای فیلتر و نمایش صفحه اصلی)
  async getTags() {
    const res = await firstValueFrom(
      this.httpService.get(`${this.baseUrl}/tags`, { params: { per_page: 100 } }),
    );
    return res.data.data ?? res.data;
  }

  // یک دسته‌بندی با slug
  async getCategoryBySlug(slug: string) {
    const res = await firstValueFrom(
      this.httpService.get(`${this.baseUrl}/public/categories/${slug}`),
    );
    return res.data.data ?? res.data;
  }

  // یک کلیدواژه با slug
  async getTagBySlug(slug: string) {
    const res = await firstValueFrom(
      this.httpService.get(`${this.baseUrl}/public/tags/${slug}`),
    );
    return res.data.data ?? res.data;
  }

  // یک صفحه اختصاصی با slug
  async getPublishedPage(slug: string) {
    const res = await firstValueFrom(
      this.httpService.get(`${this.baseUrl}/public/pages/${slug}`),
    );
    return res.data.data ?? res.data;
  }

  // فهرست همه صفحه‌های اختصاصی منتشر شده
  async getPublishedPages(params: Record<string, any> = {}) {
    const res = await firstValueFrom(
      this.httpService.get(`${this.baseUrl}/public/pages`, { params }),
    );
    return res.data;
  }

  // دیدگاه‌های تأییدشده یک مقاله
  async getComments(slug: string) {
    const res = await firstValueFrom(
      this.httpService.get(`${this.baseUrl}/public/contents/${slug}/comments`),
    );
    return res.data;
  }

  // ثبت دیدگاه جدید (بدون تأیید اولیه — نیاز به تأیید ادمین دارد)
  async postComment(
    slug: string,
    payload: { name: string; email?: string; body: string },
  ) {
    const res = await firstValueFrom(
      this.httpService.post(
        `${this.baseUrl}/public/contents/${slug}/comments`,
        payload,
      ),
    );
    return res.data;
  }

  /** پروکسی فایل‌های عمومی لاراول (/storage) برای مرورگر روی دامنهٔ سایت */
  async streamStorage(path: string) {
    const origin = this.baseUrl.replace(/\/api\/?$/, '');
    const safePath = path.replace(/^\/+/, '');
    return firstValueFrom(
      this.httpService.get(`${origin}/storage/${safePath}`, {
        responseType: 'stream',
        timeout: 15000,
        validateStatus: () => true,
      }),
    );
  }
}
