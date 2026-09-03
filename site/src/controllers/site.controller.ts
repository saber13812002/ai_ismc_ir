import {
  All,
  Controller,
  Get,
  Post,
  Body,
  Header,
  Logger,
  Query,
  Res,
  Req,
  Param,
  NotFoundException,
  UnauthorizedException,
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
        title: settings?.site_name || 'سامانه مدیریت محتوا',
        description: settings?.description || '',
        keywords: settings?.keywords,
        siteName: settings?.site_name,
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

  // صفحه همه دسته‌بندی‌ها
  @Get('categories')
  async categories(
    @Res() res: Response,
    @Req() req: Request,
  ) {
    try {
      const [categories, settings, menus] = await Promise.all([
        this.apiService.getAllCategories(),
        this.getCachedSettings(),
        this.getCachedMenus(),
      ]);

      const seo = this.seoService.buildMetaTags({
        title: 'دسته‌بندی‌ها',
        description: 'لیست همه دسته‌بندی‌های محتوا',
        keywords: 'دسته‌بندی, مقالات, اخبار',
        siteName: settings?.site_name,
        ogType: 'website',
      });

      this.renderPage(res, 'categories', {
        categories,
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
        siteName: settings?.site_name,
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
      if (e instanceof NotFoundException || e?.response?.status === 404) {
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
        siteName: settings?.site_name,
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

  // صفحه آرشیو کلیدواژه
  @Get('tag/:slug')
  async tag(
    @Param('slug') slug: string,
    @Res() res: Response,
    @Req() req: Request,
    @Query('page') page = '1',
  ) {
    try {
      const tag = await this.apiService.getTagBySlug(slug);

      if (!tag) {
        this.renderNotFound(res, req);
        return;
      }

      const [contents, settings, menus] = await Promise.all([
        this.apiService.getPublishedContents({
          tag_id: tag.id,
          page,
          per_page: '12',
        }),
        this.getCachedSettings(),
        this.getCachedMenus(),
      ]);

      const seo = this.seoService.buildMetaTags({
        title: `کلیدواژه: ${tag.name}`,
        description: `محتواهای برچسب‌خورده با ${tag.name}`,
        keywords: tag.name,
        siteName: settings?.site_name,
        ogType: 'website',
      });

      this.renderPage(res, 'tag', {
        tag,
        contents: contents.data,
        meta: contents.meta,
        filters: { tag_id: String(tag.id) },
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
        siteName: settings?.site_name,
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
        siteName: settings?.site_name,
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

  // فایل sitemap.xml — از کش استفاده میکنه و با وب‌هوک فوری آپدیت میشه
  @Get('sitemap.xml')
  async sitemap(@Res() res: Response) {
    try {
      // اگر کش وجود داره و هنوز تازه است، از کش استفاده کن
      if (this.sitemapCache && Date.now() - this.sitemapCache.lastUpdated < this.sitemapCacheTtl) {
        res.type('application/xml').send(this.sitemapCache.xml);
        return;
      }

      // در غیر این صورت، بازسازی کن
      await this.refreshSitemap();

      if (this.sitemapCache) {
        res.type('application/xml').send(this.sitemapCache.xml);
      } else {
        res.status(500).send('<error>خطا در تولید نقشه سایت</error>');
      }
    } catch (e) {
      res.status(500).send('<error>خطا در تولید نقشه سایت</error>');
    }
  }

  // وب‌هوک: دریافت نوتیفیکیت از بک‌اند برای بازسازی فوری sitemap
  @Post('webhook/sitemap')
  @Header('Content-Type', 'application/json')
  async webhookSitemap(
    @Body() body: { secret?: string; action?: string },
    @Res() res: Response,
  ) {
    const expectedSecret = this.configService.get<string>('sitemapSecret');

    // بررسی رمز عبور مشترک
    if (expectedSecret && body.secret !== expectedSecret) {
      res.status(401).json({ message: 'دسترسی غیرمجاز' });
      return;
    }

    this.logger.log(`🔔 وب‌هوک sitemap دریافت شد: ${body.action || 'refresh'}`);

    // بازسازی فوری sitemap
    await this.refreshSitemap();

    res.json({ message: 'sitemap با موفقیت بازسازی شد.', updatedAt: new Date().toISOString() });
  }

  // فایل robots.txt
  @Get('robots.txt')
  robots(@Res() res: Response) {
    const txt = `User-agent: *
Allow: /
Disallow: /search
Sitemap: ${this.siteUrl}/sitemap.xml
RSS: ${this.siteUrl}/rss.xml`;
    res.type('text/plain').send(txt);
  }

  // فایل RSS Feed
  @Get('rss.xml')
  async rss(@Res() res: Response) {
    try {
      const [contents, settings] = await Promise.all([
        this.apiService.getPublishedContents({ per_page: '20' }),
        this.getCachedSettings(),
      ]);

      const siteName = settings?.site_name || 'سامانه مدیریت محتوا';
      const siteDescription = settings?.description || '';
      const now = new Date().toUTCString();

      const items = (contents.data || []).map((c: any) => {
        const pubDate = c.published_at ? new Date(c.published_at).toUTCString() : now;
        const category = c.category ? c.category.name : '';
        const tags = c.tags ? c.tags.map((t: any) => t.name).join(', ') : '';
        const description = c.excerpt || c.meta_description || '';
        const author = c.author?.name || '';

        return `    <item>
      <title><![CDATA[${c.title}]]></title>
      <link>${this.siteUrl}/article/${c.slug}</link>
      <guid isPermaLink="true">${this.siteUrl}/article/${c.slug}</guid>
      <description><![CDATA[${description}]]></description>
      <content:encoded><![CDATA[${c.body || ''}]]></content:encoded>
      <pubDate>${pubDate}</pubDate>
      ${author ? `<dc:creator><![CDATA[${author}]]></dc:creator>` : ''}
      ${category ? `<category><![CDATA[${category}]]></category>` : ''}
      ${tags ? `<category><![CDATA[${tags}]]></category>` : ''}
      ${c.cover_image ? `<enclosure url="${c.cover_image}" type="image/jpeg" />` : ''}
    </item>`;
      }).join('\n');

      const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
  xmlns:content="http://purl.org/rss/1.0/modules/content/"
  xmlns:dc="http://purl.org/dc/elements/1.1/"
  xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title><![CDATA[${siteName}]]></title>
    <link>${this.siteUrl}</link>
    <description><![CDATA[${siteDescription}]]></description>
    <language>fa</language>
    <lastBuildDate>${now}</lastBuildDate>
    <atom:link href="${this.siteUrl}/rss.xml" rel="self" type="application/rss+xml" />
    ${settings?.default_cover_image ? `<image>
      <url>${settings.default_cover_image}</url>
      <title><![CDATA[${siteName}]]></title>
      <link>${this.siteUrl}</link>
    </image>` : ''}
${items}
  </channel>
</rss>`;

      res.type('application/rss+xml; charset=utf-8').send(rss);
    } catch (e) {
      this.logger.error('Failed to generate RSS feed', e);
      res.status(500).send('خطا در تولید RSS');
    }
  }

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
    <loc>${this.siteUrl}/tag/${t.slug}</loc>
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
    data.publicApiUrl = this.configService.get<string>('publicApiUrl') || 'http://localhost:8000/api';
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

  /** فایل‌های آپلودشدهٔ لاراول روی همان دامنهٔ سایت */
  @Get('storage/*path')
  async proxyStorage(@Param('path') path: string | string[], @Res() res: Response) {
    const rel = Array.isArray(path) ? path.join('/') : path;
    try {
      const upstream = await this.apiService.streamStorage(rel);
      res.status(upstream.status);
      const contentType = upstream.headers['content-type'];
      if (typeof contentType === 'string') {
        res.setHeader('Content-Type', contentType);
      }
      res.setHeader('Cache-Control', 'public, max-age=86400');
      upstream.data.pipe(res);
    } catch (e) {
      this.logger.warn(`storage proxy failed: ${rel}`);
      res.status(404).end();
    }
  }

  /** هر مسیر پیدا نشده → صفحه ۴۰۴ فارسی (به‌جای JSON خام) — باید آخرین route باشد */
  @All('*')
  notFound(@Req() req: Request, @Res() res: Response) {
    const accept = req.headers.accept || '';
    const wantsJson =
      req.path.startsWith('/api') ||
      (accept && !accept.includes('text/html') && !accept.includes('*/*'));
    if (wantsJson) {
      res.status(404).json({ message: 'صفحه مورد نظر یافت نشد', statusCode: 404 });
      return;
    }
    this.renderNotFound(res, req);
  }
}
