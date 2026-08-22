import {
  Controller,
  Get,
  Query,
  Res,
  Req,
  Param,
  NotFoundException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { ConfigService } from '@nestjs/config';
import { ApiService } from '../services/api.service';
import { SeoService } from '../services/seo.service';

@Controller()
export class SiteController {
  private settings: any = null;
  private menus: any[] = [];
  private settingsLoadedAt = 0;
  private menusLoadedAt = 0;
  private readonly cacheTtlMs = 60 * 1000; // ۶۰ ثانیه
  private siteUrl: string;
  private adminUrl: string;
  private sitemapCache: { xml: string; lastUpdated: number } | null = null;
  private readonly sitemapCacheTtl = 60 * 60 * 1000; // 1 hour
  private readonly logger = new Logger(SiteController.name);

  constructor(
    private apiService: ApiService,
    private seoService: SeoService,
    private configService: ConfigService,
  ) {
    this.siteUrl = this.configService.get<string>('siteUrl') || 'http://localhost:3001';
    this.adminUrl = this.configService.get<string>('adminUrl') || 'http://localhost:3000';
    this.loadSettings();
    this.refreshSitemap();
    setInterval(() => this.refreshSitemap(), this.sitemapCacheTtl);
  }

  private async loadSettings() {
    try {
      this.settings = await this.apiService.getSettings();
      this.settingsLoadedAt = Date.now();
      this.menus = await this.apiService.getMenus('main');
      this.menusLoadedAt = Date.now();
    } catch (e) {
      // تلاش مجدد
      setTimeout(() => this.loadSettings(), 5000);
    }
  }

  /** تنظیمات با کش کوتاه‌مدت (تا تغییرات پنل ادمین سریعاً اعمال شود) */
  private async getCachedSettings() {
    if (this.settings && Date.now() - this.settingsLoadedAt < this.cacheTtlMs) {
      return this.settings;
    }
    try {
      this.settings = await this.apiService.getSettings();
      this.settingsLoadedAt = Date.now();
    } catch (e) {
      // در صورت خطا، مقدار قبلی را برگردان
    }
    return this.settings;
  }

  private async getCachedMenus() {
    if (this.menus.length && Date.now() - this.menusLoadedAt < this.cacheTtlMs) {
      return this.menus;
    }
    try {
      this.menus = await this.apiService.getMenus('main');
      this.menusLoadedAt = Date.now();
    } catch (e) {
      // در صورت خطا، مقدار قبلی را برگردان
    }
    return this.menus;
  }

  // صفحه اصلی
  @Get()
  async home(
    @Res() res: Response,
    @Req() req: Request,
    @Query('page') page = '1',
    @Query('search') search = '',
    @Query('category_id') categoryId = '',
    @Query('tag_id') tagId = '',
    @Query('type') type = '',
  ) {
    try {
      const params: Record<string, string> = { page, per_page: '12' };
      if (search) params.search = search;
      if (categoryId) params.category_id = categoryId;
      if (tagId) params.tag_id = tagId;
      if (type) params.type = type;

      const [contents, categories, tags, sliderContents, settings, menus] = await Promise.all([
        this.apiService.getPublishedContents(params),
        this.apiService.getCategories(),
        this.apiService.getTags(),
        this.apiService.getPublishedContents({ per_page: '5' }).catch(() => null),
        this.getCachedSettings(),
        this.getCachedMenus(),
      ]);

      // اسلایدها: محتواهای دارای تصویر کاور (یا تصویر پیش‌فرض تنظیمات)
      const defaultCover = settings?.default_cover_image || '';
      const slides = sliderContents
        ? (sliderContents.data || []).filter((c: any) => c.cover_image || defaultCover)
        : [];

      const seo = this.seoService.buildMetaTags({
        title: settings.site_name || 'سامانه مدیریت محتوا',
        description: settings.description || '',
        keywords: settings.keywords,
        siteName: settings.site_name,
        ogType: 'website',
      });

      this.renderPage(res, 'home', {
        contents: contents.data,
        meta: contents.meta,
        categories,
        tags,
        slides,
        filters: { search, category_id: categoryId, tag_id: tagId, type },
        settings,
        menus,
        seo,
        theme: this.getTheme(req),
      });
    } catch (e) {
      this.renderError(res, e, req);
    }
  }

  // صفحه جزئیات مقاله
  @Get('article/:slug')
  async article(@Param('slug') slug: string, @Res() res: Response, @Req() req: Request) {
    try {
      const content = await this.apiService.getPublishedContent(slug);

      if (!content) {
        throw new NotFoundException('محتوا یافت نشد');
      }

      // ثبت بازدید
      this.apiService.trackView(slug);

      const [settings, menus] = await Promise.all([
        this.getCachedSettings(),
        this.getCachedMenus(),
      ]);

      const seo = this.seoService.buildMetaTags({
        title: content.meta_title || content.title,
        description: content.meta_description || content.excerpt || '',
        canonicalUrl: content.canonical_url,
        ogImage: content.og_image || content.cover_image,
        ogType: 'article',
        keywords: content.tags?.map((t: any) => t.name).join('، '),
        siteName: settings.site_name,
        schemaMarkup: content.schema_markup,
      });

      // استخراج تصاویر گالری از متن مقاله + کاور
      const galleryImages: string[] = [];
      if (content.cover_image) galleryImages.push(content.cover_image);
      if (content.body) {
        const srcRe = /<img[^>]+src=["']([^"']+)["']/gi;
        let m: RegExpExecArray | null;
        while ((m = srcRe.exec(content.body)) !== null) {
          galleryImages.push(m[1]);
        }
      }

      this.renderPage(res, 'article', {
        content,
        settings,
        menus,
        seo,
        galleryImages,
        theme: this.getTheme(req),
      });
    } catch (e) {
      if (e instanceof NotFoundException) {
        this.renderNotFound(res, req);
      } else {
        this.renderError(res, e, req);
      }
    }
  }

  // صفحه آرشیو دسته‌بندی
  @Get('category/:slug')
  async category(
    @Param('slug') slug: string,
    @Res() res: Response,
    @Req() req: Request,
    @Query('page') page = '1',
  ) {
    try {
      const category = await this.apiService.getCategoryBySlug(slug);

      if (!category) {
        this.renderNotFound(res, req);
        return;
      }

      const [contents, settings, menus] = await Promise.all([
        this.apiService.getPublishedContents({
          category_id: category.id,
          page,
          per_page: '12',
        }),
        this.getCachedSettings(),
        this.getCachedMenus(),
      ]);

      const seo = this.seoService.buildMetaTags({
        title: category.name,
        description: category.description || `محتواهای دسته‌بندی ${category.name}`,
        keywords: category.name,
        siteName: settings.site_name,
        ogType: 'website',
      });

      this.renderPage(res, 'category', {
        category,
        contents: contents.data,
        meta: contents.meta,
        filters: { category_id: String(category.id) },
        settings,
        menus,
        seo,
        theme: this.getTheme(req),
      });
    } catch (e) {
      if (e?.response?.status === 404) {
        this.renderNotFound(res, req);
        return;
      }
      this.renderError(res, e, req);
    }
  }

  // صفحه اختصاصی (آدرس مستقل /page/slug)
  @Get('page/:slug')
  async page(@Param('slug') slug: string, @Res() res: Response, @Req() req: Request) {
    try {
      const page = await this.apiService.getPublishedPage(slug);

      if (!page) {
        this.renderNotFound(res, req);
        return;
      }

      // ثبت بازدید
      this.apiService.trackView(slug);

      const [settings, menus] = await Promise.all([
        this.getCachedSettings(),
        this.getCachedMenus(),
      ]);

      const seo = this.seoService.buildMetaTags({
        title: page.meta_title || page.title,
        description: page.meta_description || page.excerpt || '',
        canonicalUrl: page.canonical_url,
        ogImage: page.og_image || page.cover_image,
        ogType: 'website',
        siteName: settings.site_name,
        schemaMarkup: page.schema_markup,
      });

      this.renderPage(res, 'page', {
        page,
        settings,
        menus,
        seo,
        theme: this.getTheme(req),
      });
    } catch (e) {
      if (e?.response?.status === 404) {
        this.renderNotFound(res, req);
        return;
      }
      this.renderError(res, e, req);
    }
  }

  // جستجو
  @Get('search')
  async search(
    @Query('q') q: string,
    @Res() res: Response,
    @Req() req: Request,
    @Query('page') page = '1',
  ) {
    try {
      const [contents, settings, menus] = await Promise.all([
        this.apiService.getPublishedContents({ search: q, page, per_page: 12 }),
        this.getCachedSettings(),
        this.getCachedMenus(),
      ]);

      const seo = this.seoService.buildMetaTags({
        title: `نتایج جستجو: ${q}`,
        description: `نتایج جستجو برای ${q}`,
        siteName: settings.site_name,
        ogType: 'website',
      });

      this.renderPage(res, 'search', {
        contents: contents.data,
        meta: contents.meta,
        query: q,
        settings,
        menus,
        seo,
        theme: this.getTheme(req),
      });
    } catch (e) {
      this.renderError(res, e, req);
    }
  }

  // فایل sitemap.xml
  @Get('sitemap.xml')
  async sitemap(@Res() res: Response) {
    try {
      const allContents: any[] = [];
      let page = 1;
      let hasMore = true;

      while (hasMore) {
        const res = await this.apiService.getPublishedContents({ page, per_page: 50 });
        allContents.push(...res.data);
        hasMore = res.meta.current_page < res.meta.last_page;
        page++;
      }

      // صفحات اختصاصی (آدرس مستقل /page/slug)
      const pagesResult = await this.apiService.getPublishedPages({ per_page: 100 }).catch(() => null);
      const pages = pagesResult?.data || [];

      const urls = allContents.map((c) => {
        return `  <url>
    <loc>${this.siteUrl}/article/${c.slug}</loc>
    <lastmod>${c.updated_at}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`;
      }).join('\n');

      const pageUrls = pages.map((p: any) => {
        return `  <url>
    <loc>${this.siteUrl}/page/${p.slug}</loc>
    <lastmod>${p.updated_at}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.5</priority>
  </url>`;
      }).join('\n');

      const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${this.siteUrl}</loc>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
${urls}
${pageUrls}
</urlset>`;

      res.type('text/xml').send(xml);
    } catch (e) {
      res.status(500).send('<error>خطا در تولید نقشه سایت</error>');
    }
  }

  // فایل robots.txt
  @Get('robots.txt')
  robots(@Res() res: Response) {
    const txt = `User-agent: *
Allow: /
Disallow: /search
Sitemap: ${this.siteUrl}/sitemap.xml`;

  private async refreshSitemap() {
    try {
      const xml = await this.generateSitemapXml();
      this.sitemapCache = { xml, lastUpdated: Date.now() };
    } catch (e) {
      this.logger.error('Failed to refresh sitemap', e);
    }
  }

  private async generateSitemapXml(): Promise<string> {
    const allContents: any[] = [];
    let page = 1;
    let hasMore = true;

    while (hasMore) {
      const res = await this.apiService.getPublishedContents({ page, per_page: 50 });
      allContents.push(...res.data);
      hasMore = res.meta.current_page < res.meta.last_page;
      page++;
    }

    const pagesResult = await this.apiService.getPublishedPages({ per_page: 100 }).catch(() => null);
    const pages = pagesResult?.data || [];

    let categories: any[] = [];
    let tags: any[] = [];
    try {
      categories = await this.apiService.getCategories();
    } catch (e) {
      this.logger.warn('Failed to fetch categories for sitemap', e);
    }
    try {
      tags = await this.apiService.getTags();
    } catch (e) {
      this.logger.warn('Failed to fetch tags for sitemap', e);
    }

    const urls = allContents.map((c) => {
      return `  <url>
    <loc>${this.siteUrl}/article/${c.slug}</loc>
    <lastmod>${c.updated_at}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`;
    }).join('\n');

    const pageUrls = pages.map((p: any) => {
      return `  <url>
    <loc>${this.siteUrl}/page/${p.slug}</loc>
    <lastmod>${p.updated_at}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.5</priority>
  </url>`;
    }).join('\n');

    const categoryUrls = categories.map((c) => {
      return `  <url>
    <loc>${this.siteUrl}/category/${c.slug}</loc>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>`;
    }).join('\n');

    const tagUrls = tags.map((t) => {
      return `  <url>
    <loc>${this.siteUrl}/?tag_id=${t.id}</loc>
    <changefreq>monthly</changefreq>
    <priority>0.4</priority>
  </url>`;
    }).join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${this.siteUrl}</loc>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
${urls}
${pageUrls}
${categoryUrls}
${tagUrls}
</urlset>`;
  }    res.type('text/plain').send(txt);
  }

  /** ساخت query string با حفظ فیلترها برای صفحه‌بندی */
  private buildQuery(filters: any, overrides: Record<string, any> = {}): string {
    const q: Record<string, string> = {};
    if (filters.search) q.search = filters.search;
    if (filters.category_id) q.category_id = filters.category_id;
    if (filters.tag_id) q.tag_id = filters.tag_id;
    if (filters.type) q.type = filters.type;
    Object.entries(overrides).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') q[k] = String(v);
    });
    return new URLSearchParams(q).toString();
  }

  /** خواندن تم از کوکی (پیش‌فرض: روشن) */
  private getTheme(req: Request): string {
    const theme = (req as any).cookies?.theme;
    return theme === 'dark' ? 'dark' : 'light';
  }

  private renderPage(res: Response, view: string, data: any) {
    // helper صفحه‌بندی برای قالب‌ها
    data.buildQuery = (overrides: Record<string, any> = {}) =>
      this.buildQuery(data.filters || {}, overrides);
    // آدرس پنل مدیریت برای فوتر
    data.adminUrl = this.adminUrl;
    res.render(view, data);
  }

  private renderError(res: Response, error: any, req?: Request) {
    res.status(500).render('error', {
      message: 'خطایی رخ داده است',
      settings: this.settings,
      menus: this.menus,
      seo: '<title>خطا</title>',
      theme: req ? this.getTheme(req) : 'light',
    });
  }

  /** صفحه 404 با کد وضعیت واقعی 404 */
  private renderNotFound(res: Response, req?: Request) {
    res.status(404).render('404', {
      settings: this.settings,
      menus: this.menus,
      seo: '<title>صفحه یافت نشد</title>',
      theme: req ? this.getTheme(req) : 'light',
    });
  }
}
