"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var SiteController_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SiteController = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const api_service_1 = require("../services/api.service");
const seo_service_1 = require("../services/seo.service");
let SiteController = SiteController_1 = class SiteController {
    apiService;
    seoService;
    configService;
    settings = null;
    menus = [];
    settingsLoadedAt = 0;
    menusLoadedAt = 0;
    cacheTtlMs = 60 * 1000;
    siteUrl;
    adminUrl;
    sitemapCache = null;
    sitemapCacheTtl = 60 * 60 * 1000;
    logger = new common_1.Logger(SiteController_1.name);
    constructor(apiService, seoService, configService) {
        this.apiService = apiService;
        this.seoService = seoService;
        this.configService = configService;
        this.siteUrl = this.configService.get('siteUrl') || 'http://localhost:3001';
        this.adminUrl = this.configService.get('adminUrl') || 'http://localhost:3000';
        this.loadSettings();
        this.refreshSitemap();
        setInterval(() => this.refreshSitemap(), this.sitemapCacheTtl);
    }
    async loadSettings() {
        try {
            this.settings = await this.apiService.getSettings();
            this.settingsLoadedAt = Date.now();
            this.menus = await this.apiService.getMenus('main');
            this.menusLoadedAt = Date.now();
        }
        catch (e) {
            setTimeout(() => this.loadSettings(), 5000);
        }
    }
    async getCachedSettings() {
        if (this.settings && Date.now() - this.settingsLoadedAt < this.cacheTtlMs) {
            return this.settings;
        }
        try {
            this.settings = await this.apiService.getSettings();
            this.settingsLoadedAt = Date.now();
        }
        catch (e) {
        }
        return this.settings;
    }
    async getCachedMenus() {
        if (this.menus.length && Date.now() - this.menusLoadedAt < this.cacheTtlMs) {
            return this.menus;
        }
        try {
            this.menus = await this.apiService.getMenus('main');
            this.menusLoadedAt = Date.now();
        }
        catch (e) {
        }
        return this.menus;
    }
    async home(res, req, page = '1', search = '', categoryId = '', tagId = '', type = '') {
        try {
            const params = { page, per_page: '12' };
            if (search)
                params.search = search;
            if (categoryId)
                params.category_id = categoryId;
            if (tagId)
                params.tag_id = tagId;
            if (type)
                params.type = type;
            const [contents, categories, tags, sliderContents, settings, menus] = await Promise.all([
                this.apiService.getPublishedContents(params),
                this.apiService.getCategories(),
                this.apiService.getTags(),
                this.apiService.getPublishedContents({ per_page: '5' }).catch(() => null),
                this.getCachedSettings(),
                this.getCachedMenus(),
            ]);
            const defaultCover = settings?.default_cover_image || '';
            const slides = sliderContents
                ? (sliderContents.data || []).filter((c) => c.cover_image || defaultCover)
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
        }
        catch (e) {
            this.renderError(res, e, req);
        }
    }
    async categories(res, req) {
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
        }
        catch (e) {
            this.renderError(res, e, req);
        }
    }
    async article(slug, res, req) {
        try {
            const content = await this.apiService.getPublishedContent(slug);
            if (!content) {
                throw new common_1.NotFoundException('محتوا یافت نشد');
            }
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
                keywords: content.tags?.map((t) => t.name).join('، '),
                siteName: settings?.site_name,
                schemaMarkup: content.schema_markup,
            });
            const galleryImages = [];
            if (content.cover_image)
                galleryImages.push(content.cover_image);
            if (content.body) {
                const srcRe = /<img[^>]+src=["']([^"']+)["']/gi;
                let m;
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
        }
        catch (e) {
            if (e instanceof common_1.NotFoundException || e?.response?.status === 404) {
                this.renderNotFound(res, req);
            }
            else {
                this.renderError(res, e, req);
            }
        }
    }
    async category(slug, res, req, page = '1') {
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
        }
        catch (e) {
            if (e?.response?.status === 404) {
                this.renderNotFound(res, req);
                return;
            }
            this.renderError(res, e, req);
        }
    }
    async tag(slug, res, req, page = '1') {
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
        }
        catch (e) {
            if (e?.response?.status === 404) {
                this.renderNotFound(res, req);
                return;
            }
            this.renderError(res, e, req);
        }
    }
    async page(slug, res, req) {
        try {
            const page = await this.apiService.getPublishedPage(slug);
            if (!page) {
                this.renderNotFound(res, req);
                return;
            }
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
        }
        catch (e) {
            if (e?.response?.status === 404) {
                this.renderNotFound(res, req);
                return;
            }
            this.renderError(res, e, req);
        }
    }
    async search(q, res, req, page = '1') {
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
        }
        catch (e) {
            this.renderError(res, e, req);
        }
    }
    async sitemap(res) {
        try {
            if (this.sitemapCache && Date.now() - this.sitemapCache.lastUpdated < this.sitemapCacheTtl) {
                res.type('application/xml').send(this.sitemapCache.xml);
                return;
            }
            await this.refreshSitemap();
            if (this.sitemapCache) {
                res.type('application/xml').send(this.sitemapCache.xml);
            }
            else {
                res.status(500).send('<error>خطا در تولید نقشه سایت</error>');
            }
        }
        catch (e) {
            res.status(500).send('<error>خطا در تولید نقشه سایت</error>');
        }
    }
    async webhookSitemap(body, res) {
        const expectedSecret = this.configService.get('sitemapSecret');
        if (expectedSecret && body.secret !== expectedSecret) {
            res.status(401).json({ message: 'دسترسی غیرمجاز' });
            return;
        }
        this.logger.log(`🔔 وب‌هوک sitemap دریافت شد: ${body.action || 'refresh'}`);
        await this.refreshSitemap();
        res.json({ message: 'sitemap با موفقیت بازسازی شد.', updatedAt: new Date().toISOString() });
    }
    robots(res) {
        const txt = `User-agent: *
Allow: /
Disallow: /search
Sitemap: ${this.siteUrl}/sitemap.xml
RSS: ${this.siteUrl}/rss.xml`;
        res.type('text/plain').send(txt);
    }
    async rss(res) {
        try {
            const [contents, settings] = await Promise.all([
                this.apiService.getPublishedContents({ per_page: '20' }),
                this.getCachedSettings(),
            ]);
            const siteName = settings?.site_name || 'سامانه مدیریت محتوا';
            const siteDescription = settings?.description || '';
            const now = new Date().toUTCString();
            const items = (contents.data || []).map((c) => {
                const pubDate = c.published_at ? new Date(c.published_at).toUTCString() : now;
                const category = c.category ? c.category.name : '';
                const tags = c.tags ? c.tags.map((t) => t.name).join(', ') : '';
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
        }
        catch (e) {
            this.logger.error('Failed to generate RSS feed', e);
            res.status(500).send('خطا در تولید RSS');
        }
    }
    async refreshSitemap() {
        try {
            const xml = await this.generateSitemapXml();
            this.sitemapCache = { xml, lastUpdated: Date.now() };
        }
        catch (e) {
            this.logger.error('Failed to refresh sitemap', e);
        }
    }
    async generateSitemapXml() {
        const allContents = [];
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
        let categories = [];
        let tags = [];
        try {
            categories = await this.apiService.getCategories();
        }
        catch (e) {
            this.logger.warn('Failed to fetch categories for sitemap', e);
        }
        try {
            tags = await this.apiService.getTags();
        }
        catch (e) {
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
        const pageUrls = pages.map((p) => {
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
    buildQuery(filters, overrides = {}) {
        const q = {};
        if (filters.search)
            q.search = filters.search;
        if (filters.category_id)
            q.category_id = filters.category_id;
        if (filters.tag_id)
            q.tag_id = filters.tag_id;
        if (filters.type)
            q.type = filters.type;
        Object.entries(overrides).forEach(([k, v]) => {
            if (v !== undefined && v !== null && v !== '')
                q[k] = String(v);
        });
        return new URLSearchParams(q).toString();
    }
    getTheme(req) {
        const theme = req.cookies?.theme;
        return theme === 'dark' ? 'dark' : 'light';
    }
    renderPage(res, view, data) {
        data.buildQuery = (overrides = {}) => this.buildQuery(data.filters || {}, overrides);
        data.adminUrl = this.adminUrl;
        data.publicApiUrl = this.configService.get('publicApiUrl') || 'http://localhost:8000/api';
        res.render(view, data);
    }
    renderError(res, error, req) {
        res.status(500).render('error', {
            message: 'خطایی رخ داده است',
            settings: this.settings,
            menus: this.menus,
            seo: '<title>خطا</title>',
            theme: req ? this.getTheme(req) : 'light',
        });
    }
    renderNotFound(res, req) {
        res.status(404).render('404', {
            settings: this.settings,
            menus: this.menus,
            seo: '<title>صفحه یافت نشد</title>',
            theme: req ? this.getTheme(req) : 'light',
        });
    }
    async proxyStorage(path, res) {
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
        }
        catch (e) {
            this.logger.warn(`storage proxy failed: ${rel}`);
            res.status(404).end();
        }
    }
    notFound(req, res) {
        const accept = req.headers.accept || '';
        const wantsJson = req.path.startsWith('/api') ||
            (accept && !accept.includes('text/html') && !accept.includes('*/*'));
        if (wantsJson) {
            res.status(404).json({ message: 'صفحه مورد نظر یافت نشد', statusCode: 404 });
            return;
        }
        this.renderNotFound(res, req);
    }
};
exports.SiteController = SiteController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, common_1.Res)()),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Query)('page')),
    __param(3, (0, common_1.Query)('search')),
    __param(4, (0, common_1.Query)('category_id')),
    __param(5, (0, common_1.Query)('tag_id')),
    __param(6, (0, common_1.Query)('type')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, Object, Object, Object, Object, Object]),
    __metadata("design:returntype", Promise)
], SiteController.prototype, "home", null);
__decorate([
    (0, common_1.Get)('categories'),
    __param(0, (0, common_1.Res)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], SiteController.prototype, "categories", null);
__decorate([
    (0, common_1.Get)('article/:slug'),
    __param(0, (0, common_1.Param)('slug')),
    __param(1, (0, common_1.Res)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], SiteController.prototype, "article", null);
__decorate([
    (0, common_1.Get)('category/:slug'),
    __param(0, (0, common_1.Param)('slug')),
    __param(1, (0, common_1.Res)()),
    __param(2, (0, common_1.Req)()),
    __param(3, (0, common_1.Query)('page')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object, Object]),
    __metadata("design:returntype", Promise)
], SiteController.prototype, "category", null);
__decorate([
    (0, common_1.Get)('tag/:slug'),
    __param(0, (0, common_1.Param)('slug')),
    __param(1, (0, common_1.Res)()),
    __param(2, (0, common_1.Req)()),
    __param(3, (0, common_1.Query)('page')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object, Object]),
    __metadata("design:returntype", Promise)
], SiteController.prototype, "tag", null);
__decorate([
    (0, common_1.Get)('page/:slug'),
    __param(0, (0, common_1.Param)('slug')),
    __param(1, (0, common_1.Res)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], SiteController.prototype, "page", null);
__decorate([
    (0, common_1.Get)('search'),
    __param(0, (0, common_1.Query)('q')),
    __param(1, (0, common_1.Res)()),
    __param(2, (0, common_1.Req)()),
    __param(3, (0, common_1.Query)('page')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object, Object]),
    __metadata("design:returntype", Promise)
], SiteController.prototype, "search", null);
__decorate([
    (0, common_1.Get)('sitemap.xml'),
    __param(0, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], SiteController.prototype, "sitemap", null);
__decorate([
    (0, common_1.Post)('webhook/sitemap'),
    (0, common_1.Header)('Content-Type', 'application/json'),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], SiteController.prototype, "webhookSitemap", null);
__decorate([
    (0, common_1.Get)('robots.txt'),
    __param(0, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], SiteController.prototype, "robots", null);
__decorate([
    (0, common_1.Get)('rss.xml'),
    __param(0, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], SiteController.prototype, "rss", null);
__decorate([
    (0, common_1.Get)('storage/*path'),
    __param(0, (0, common_1.Param)('path')),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], SiteController.prototype, "proxyStorage", null);
__decorate([
    (0, common_1.All)('*'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], SiteController.prototype, "notFound", null);
exports.SiteController = SiteController = SiteController_1 = __decorate([
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [api_service_1.ApiService,
        seo_service_1.SeoService,
        config_1.ConfigService])
], SiteController);
//# sourceMappingURL=site.controller.js.map