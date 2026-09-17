/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-return */
import {
  All,
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Logger,
  NotFoundException,
  Param,
  Post,
  Query,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import type { Response } from 'express';
import { ConfigService } from '@nestjs/config';
import { ApiService } from '../services/api.service';

/**
 * Headless public API consumed by the Next.js frontend.
 *
 * The former EJS templates remain in /views and their VOD stylesheet remains
 * in /public as an implementation reference. This controller intentionally
 * exposes the same data as JSON instead of rendering HTML.
 */
@Controller('api/v1')
export class SiteController {
  private readonly cacheTtlMs = 60 * 1000;
  private readonly sitemapCacheTtl = 60 * 60 * 1000;
  private readonly logger = new Logger(SiteController.name);
  private readonly siteUrl: string;
  private cachedSettings: any = null;
  private menus: any[] = [];
  private settingsLoadedAt = 0;
  private menusLoadedAt = 0;
  private sitemapCache: { xml: string; lastUpdated: number } | null = null;

  constructor(
    private readonly apiService: ApiService,
    private readonly configService: ConfigService,
  ) {
    this.siteUrl =
      this.configService.get<string>('siteUrl') || 'http://localhost:3002';
  }

  @Get('home')
  async home(
    @Query('page') page = '1',
    @Query('search') search = '',
    @Query('category_id') categoryId = '',
    @Query('tag_id') tagId = '',
    @Query('type') type = '',
  ) {
    const params: Record<string, string> = { page, per_page: '12' };
    if (search) params.search = search;
    if (categoryId) params.category_id = categoryId;
    if (tagId) params.tag_id = tagId;
    if (type) params.type = type;

    const [contents, categories, tags, featuredContents, settings, menus] =
      await Promise.all([
        this.apiService.getPublishedContents(params),
        this.apiService.getCategories(),
        this.apiService.getTags(),
        this.apiService.getPublishedContents({ per_page: '5' }),
        this.getCachedSettings(),
        this.getCachedMenus(),
      ]);

    const defaultCover = settings?.default_cover_image || '';
    const featured = (featuredContents.data || []).filter(
      (content: any) => content.cover_image || defaultCover,
    );
    const featuredCategoryIds = Array.isArray(settings?.featured_category_ids)
      ? settings.featured_category_ids.map(Number)
      : [];
    const featuredCategories = featuredCategoryIds
      .map((id: number) => categories.find((category: any) => category.id === id))
      .filter(Boolean);

    return {
      data: {
        contents: contents.data || [],
        categories,
        tags,
        featured,
        settings,
        home: {
          hero_content: settings?.hero_content || null,
          featured_categories: featuredCategories,
        },
        menus,
        filters: { search, category_id: categoryId, tag_id: tagId, type },
      },
      meta: contents.meta,
    };
  }

  @Get('articles')
  async articles(@Query('page') page = '1') {
    const contents = await this.apiService.getPublishedContents({
      page,
      per_page: '12',
    });
    return { data: contents.data || [], meta: contents.meta };
  }

  @Get('articles/:slug')
  async article(@Param('slug') slug: string) {
    const content = await this.apiService.getPublishedContent(slug);
    if (!content) throw new NotFoundException('محتوا یافت نشد.');
    return { data: content };
  }

  /** ثبت بازدید جدا از GET تا SSR و cacheهای Next بدون side effect بمانند. */
  @Post('articles/:slug/view')
  async trackArticleView(@Param('slug') slug: string) {
    await this.apiService.trackView(slug);
    return { data: { slug, tracked: true } };
  }

  @Get('pages/:slug')
  async page(@Param('slug') slug: string) {
    const page = await this.apiService.getPublishedPage(slug);
    if (!page) throw new NotFoundException('صفحه یافت نشد.');
    return { data: page };
  }

  @Get('categories')
  async categories() {
    return { data: await this.apiService.getAllCategories() };
  }

  @Get('categories/:slug')
  async category(@Param('slug') slug: string, @Query('page') page = '1') {
    const category = await this.apiService.getCategoryBySlug(slug);
    if (!category) throw new NotFoundException('دسته‌بندی یافت نشد.');
    const contents = await this.apiService.getPublishedContents({
      category_id: category.id,
      page,
      per_page: '12',
    });
    return {
      data: { category, contents: contents.data || [] },
      meta: contents.meta,
    };
  }

  @Get('tags/:slug')
  async tag(@Param('slug') slug: string, @Query('page') page = '1') {
    const tag = await this.apiService.getTagBySlug(slug);
    if (!tag) throw new NotFoundException('کلیدواژه یافت نشد.');
    const contents = await this.apiService.getPublishedContents({
      tag_id: tag.id,
      page,
      per_page: '12',
    });
    return {
      data: { tag, contents: contents.data || [] },
      meta: contents.meta,
    };
  }

  @Get('search')
  async search(@Query('q') q = '', @Query('page') page = '1') {
    const contents = await this.apiService.getPublishedContents({
      search: q,
      page,
      per_page: '12',
    });
    return {
      data: { query: q, contents: contents.data || [] },
      meta: contents.meta,
    };
  }

  @Get('settings')
  async settings() {
    return { data: await this.getCachedSettings() };
  }

  @Get('menus')
  async getMenus(@Query('location') location = 'main') {
    return { data: await this.getCachedMenus(location) };
  }

  @Get('sitemap.xml')
  async sitemap(@Res() res: Response) {
    if (
      !this.sitemapCache ||
      Date.now() - this.sitemapCache.lastUpdated >= this.sitemapCacheTtl
    ) {
      await this.refreshSitemap();
    }
    if (!this.sitemapCache) {
      res
        .status(500)
        .type('application/xml')
        .send('<error>خطا در تولید نقشه سایت</error>');
      return;
    }
    res.type('application/xml').send(this.sitemapCache.xml);
  }

  @Post('webhooks/sitemap')
  @Header('Content-Type', 'application/json')
  async webhookSitemap(@Body() body: { secret?: string; action?: string }) {
    const expectedSecret = this.configService.get<string>('sitemapSecret');
    if (expectedSecret && body.secret !== expectedSecret) {
      throw new UnauthorizedException('دسترسی غیرمجاز');
    }
    await this.refreshSitemap();
    return {
      data: {
        action: body.action || 'refresh',
        updatedAt: new Date().toISOString(),
      },
    };
  }

  @Get('robots.txt')
  robots(@Res() res: Response) {
    res.type('text/plain').send(`User-agent: *
Allow: /
Disallow: /search
Sitemap: ${this.siteUrl}/api/v1/sitemap.xml`);
  }

  private async getCachedSettings() {
    if (
      this.cachedSettings &&
      Date.now() - this.settingsLoadedAt < this.cacheTtlMs
    )
      return this.cachedSettings;
    this.cachedSettings = await this.apiService.getSettings();
    this.settingsLoadedAt = Date.now();
    return this.cachedSettings;
  }

  private async getCachedMenus(location = 'main') {
    if (
      location === 'main' &&
      this.menus.length &&
      Date.now() - this.menusLoadedAt < this.cacheTtlMs
    ) {
      return this.menus;
    }
    const menus = await this.apiService.getMenus(location);
    if (location === 'main') {
      this.menus = menus;
      this.menusLoadedAt = Date.now();
    }
    return menus;
  }

  private async refreshSitemap() {
    try {
      const contents: any[] = [];
      let page = 1;
      let hasMore = true;
      while (hasMore) {
        const result = await this.apiService.getPublishedContents({
          page,
          per_page: 50,
        });
        contents.push(...(result.data || []));
        hasMore = result.meta?.current_page < result.meta?.last_page;
        page++;
      }

      const [pagesResult, categories, tags] = await Promise.all([
        this.apiService.getPublishedPages({ per_page: 100 }),
        this.apiService.getCategories(),
        this.apiService.getTags(),
      ]);
      const urls = [
        { path: '', priority: '1.0', frequency: 'daily' },
        ...contents.map((item) => ({
          path: `/article/${item.slug}`,
          priority: '0.8',
          frequency: 'weekly',
          updatedAt: item.updated_at,
        })),
        ...(pagesResult.data || []).map((item: any) => ({
          path: `/page/${item.slug}`,
          priority: '0.5',
          frequency: 'monthly',
          updatedAt: item.updated_at,
        })),
        ...categories.map((item: any) => ({
          path: `/category/${item.slug}`,
          priority: '0.7',
          frequency: 'weekly',
        })),
        ...tags.map((item: any) => ({
          path: `/tag/${item.slug}`,
          priority: '0.4',
          frequency: 'monthly',
        })),
      ];
      const xmlUrls = urls
        .map(
          (item) => `  <url>
    <loc>${this.siteUrl}${item.path}</loc>
    ${item.updatedAt ? `<lastmod>${item.updatedAt}</lastmod>` : ''}
    <changefreq>${item.frequency}</changefreq>
    <priority>${item.priority}</priority>
  </url>`,
        )
        .join('\n');
      this.sitemapCache = {
        xml: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${xmlUrls}
</urlset>`,
        lastUpdated: Date.now(),
      };
    } catch (error) {
      this.logger.error('Failed to refresh sitemap', error);
    }
  }

  /** دیدگاه‌های تأییدشده یک مقاله */
  @Get('articles/:slug/comments')
  async getArticleComments(@Param('slug') slug: string) {
    return await this.apiService.getComments(slug);
  }

  /** ثبت دیدگاه جدید برای یک مقاله */
  @Post('articles/:slug/comments')
  @HttpCode(201)
  async postArticleComment(
    @Param('slug') slug: string,
    @Body() body: { name?: string; email?: string; body?: string },
  ) {
    if (!body.name || !body.body) {
      throw new BadRequestException('نام و متن دیدگاه الزامی است.');
    }
    return await this.apiService.postComment(slug, {
      name: body.name,
      email: body.email,
      body: body.body,
    });
  }

  @All('*')
  notFound() {
    throw new NotFoundException('مسیر API یافت نشد.');
  }
}
