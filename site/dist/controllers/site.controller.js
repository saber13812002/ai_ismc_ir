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
    logger = new Logger(SiteController_1.name);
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
                siteName: settings.site_name,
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
            if (e instanceof common_1.NotFoundException) {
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
        }
        catch (e) {
            this.renderError(res, e, req);
        }
    }
    async sitemap(res) {
        try {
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
        }
        catch (e) {
            res.status(500).send('<error>خطا در تولید نقشه سایت</error>');
        }
    }
    robots(res) {
        const txt = `User-agent: *
Allow: /
Disallow: /search
Sitemap: ${this.siteUrl}/sitemap.xml`;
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
    }
    res;
    type() { }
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
    (0, common_1.Get)('robots.txt'),
    __param(0, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], SiteController.prototype, "robots", null);
exports.SiteController = SiteController = SiteController_1 = __decorate([
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [api_service_1.ApiService,
        seo_service_1.SeoService,
        config_1.ConfigService])
], SiteController);
buildQuery(filters, any, overrides, (Record) = {});
string;
{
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
getTheme(req, Request);
string;
{
    const theme = req.cookies?.theme;
    return theme === 'dark' ? 'dark' : 'light';
}
renderPage(res, Response, view, string, data, any);
{
    data.buildQuery = (overrides = {}) => this.buildQuery(data.filters || {}, overrides);
    data.adminUrl = this.adminUrl;
    res.render(view, data);
}
renderError(res, Response, error, any, req ?  : Request);
{
    res.status(500).render('error', {
        message: 'خطایی رخ داده است',
        settings: this.settings,
        menus: this.menus,
        seo: '<title>خطا</title>',
        theme: req ? this.getTheme(req) : 'light',
    });
}
renderNotFound(res, Response, req ?  : Request);
{
    res.status(404).render('404', {
        settings: this.settings,
        menus: this.menus,
        seo: '<title>صفحه یافت نشد</title>',
        theme: req ? this.getTheme(req) : 'light',
    });
}
//# sourceMappingURL=site.controller.js.map