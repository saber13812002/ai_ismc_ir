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
let SiteController = SiteController_1 = class SiteController {
    apiService;
    configService;
    cacheTtlMs = 60 * 1000;
    sitemapCacheTtl = 60 * 60 * 1000;
    logger = new common_1.Logger(SiteController_1.name);
    siteUrl;
    cachedSettings = null;
    menus = [];
    settingsLoadedAt = 0;
    menusLoadedAt = 0;
    sitemapCache = null;
    constructor(apiService, configService) {
        this.apiService = apiService;
        this.configService = configService;
        this.siteUrl =
            this.configService.get('siteUrl') || 'http://localhost:3002';
    }
    async home(page = '1', search = '', categoryId = '', tagId = '', type = '') {
        const params = { page, per_page: '12' };
        if (search)
            params.search = search;
        if (categoryId)
            params.category_id = categoryId;
        if (tagId)
            params.tag_id = tagId;
        if (type)
            params.type = type;
        const [contents, categories, tags, featuredContents, settings, menus] = await Promise.all([
            this.apiService.getPublishedContents(params),
            this.apiService.getCategories(),
            this.apiService.getTags(),
            this.apiService.getPublishedContents({ per_page: '5' }),
            this.getCachedSettings(),
            this.getCachedMenus(),
        ]);
        const defaultCover = settings?.default_cover_image || '';
        const featured = (featuredContents.data || []).filter((content) => content.cover_image || defaultCover);
        const featuredCategoryIds = Array.isArray(settings?.featured_category_ids)
            ? settings.featured_category_ids.map(Number)
            : [];
        const featuredCategories = featuredCategoryIds
            .map((id) => categories.find((category) => category.id === id))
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
    async articles(page = '1') {
        const contents = await this.apiService.getPublishedContents({
            page,
            per_page: '12',
        });
        return { data: contents.data || [], meta: contents.meta };
    }
    async article(slug) {
        const content = await this.apiService.getPublishedContent(slug);
        if (!content)
            throw new common_1.NotFoundException('محتوا یافت نشد.');
        return { data: content };
    }
    async trackArticleView(slug) {
        await this.apiService.trackView(slug);
        return { data: { slug, tracked: true } };
    }
    async page(slug) {
        const page = await this.apiService.getPublishedPage(slug);
        if (!page)
            throw new common_1.NotFoundException('صفحه یافت نشد.');
        return { data: page };
    }
    async categories() {
        return { data: await this.apiService.getAllCategories() };
    }
    async category(slug, page = '1') {
        const category = await this.apiService.getCategoryBySlug(slug);
        if (!category)
            throw new common_1.NotFoundException('دسته‌بندی یافت نشد.');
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
    async tag(slug, page = '1') {
        const tag = await this.apiService.getTagBySlug(slug);
        if (!tag)
            throw new common_1.NotFoundException('کلیدواژه یافت نشد.');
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
    async search(q = '', page = '1') {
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
    async settings() {
        return { data: await this.getCachedSettings() };
    }
    async getMenus(location = 'main') {
        return { data: await this.getCachedMenus(location) };
    }
    async sitemap(res) {
        if (!this.sitemapCache ||
            Date.now() - this.sitemapCache.lastUpdated >= this.sitemapCacheTtl) {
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
    async webhookSitemap(body) {
        const expectedSecret = this.configService.get('sitemapSecret');
        if (expectedSecret && body.secret !== expectedSecret) {
            throw new common_1.UnauthorizedException('دسترسی غیرمجاز');
        }
        await this.refreshSitemap();
        return {
            data: {
                action: body.action || 'refresh',
                updatedAt: new Date().toISOString(),
            },
        };
    }
    robots(res) {
        res.type('text/plain').send(`User-agent: *
Allow: /
Disallow: /search
Sitemap: ${this.siteUrl}/api/v1/sitemap.xml`);
    }
    async getCachedSettings() {
        if (this.cachedSettings &&
            Date.now() - this.settingsLoadedAt < this.cacheTtlMs)
            return this.cachedSettings;
        this.cachedSettings = await this.apiService.getSettings();
        this.settingsLoadedAt = Date.now();
        return this.cachedSettings;
    }
    async getCachedMenus(location = 'main') {
        if (location === 'main' &&
            this.menus.length &&
            Date.now() - this.menusLoadedAt < this.cacheTtlMs) {
            return this.menus;
        }
        const menus = await this.apiService.getMenus(location);
        if (location === 'main') {
            this.menus = menus;
            this.menusLoadedAt = Date.now();
        }
        return menus;
    }
    async refreshSitemap() {
        try {
            const contents = [];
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
                ...(pagesResult.data || []).map((item) => ({
                    path: `/page/${item.slug}`,
                    priority: '0.5',
                    frequency: 'monthly',
                    updatedAt: item.updated_at,
                })),
                ...categories.map((item) => ({
                    path: `/category/${item.slug}`,
                    priority: '0.7',
                    frequency: 'weekly',
                })),
                ...tags.map((item) => ({
                    path: `/tag/${item.slug}`,
                    priority: '0.4',
                    frequency: 'monthly',
                })),
            ];
            const xmlUrls = urls
                .map((item) => `  <url>
    <loc>${this.siteUrl}${item.path}</loc>
    ${item.updatedAt ? `<lastmod>${item.updatedAt}</lastmod>` : ''}
    <changefreq>${item.frequency}</changefreq>
    <priority>${item.priority}</priority>
  </url>`)
                .join('\n');
            this.sitemapCache = {
                xml: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${xmlUrls}
</urlset>`,
                lastUpdated: Date.now(),
            };
        }
        catch (error) {
            this.logger.error('Failed to refresh sitemap', error);
        }
    }
    async getArticleComments(slug) {
        return await this.apiService.getComments(slug);
    }
    async postArticleComment(slug, body) {
        if (!body.name || !body.body) {
            throw new common_1.BadRequestException('نام و متن دیدگاه الزامی است.');
        }
        return await this.apiService.postComment(slug, {
            name: body.name,
            email: body.email,
            body: body.body,
        });
    }
    notFound() {
        throw new common_1.NotFoundException('مسیر API یافت نشد.');
    }
};
exports.SiteController = SiteController;
__decorate([
    (0, common_1.Get)('home'),
    __param(0, (0, common_1.Query)('page')),
    __param(1, (0, common_1.Query)('search')),
    __param(2, (0, common_1.Query)('category_id')),
    __param(3, (0, common_1.Query)('tag_id')),
    __param(4, (0, common_1.Query)('type')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, Object, Object, Object]),
    __metadata("design:returntype", Promise)
], SiteController.prototype, "home", null);
__decorate([
    (0, common_1.Get)('articles'),
    __param(0, (0, common_1.Query)('page')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], SiteController.prototype, "articles", null);
__decorate([
    (0, common_1.Get)('articles/:slug'),
    __param(0, (0, common_1.Param)('slug')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], SiteController.prototype, "article", null);
__decorate([
    (0, common_1.Post)('articles/:slug/view'),
    __param(0, (0, common_1.Param)('slug')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], SiteController.prototype, "trackArticleView", null);
__decorate([
    (0, common_1.Get)('pages/:slug'),
    __param(0, (0, common_1.Param)('slug')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], SiteController.prototype, "page", null);
__decorate([
    (0, common_1.Get)('categories'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SiteController.prototype, "categories", null);
__decorate([
    (0, common_1.Get)('categories/:slug'),
    __param(0, (0, common_1.Param)('slug')),
    __param(1, (0, common_1.Query)('page')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], SiteController.prototype, "category", null);
__decorate([
    (0, common_1.Get)('tags/:slug'),
    __param(0, (0, common_1.Param)('slug')),
    __param(1, (0, common_1.Query)('page')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], SiteController.prototype, "tag", null);
__decorate([
    (0, common_1.Get)('search'),
    __param(0, (0, common_1.Query)('q')),
    __param(1, (0, common_1.Query)('page')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], SiteController.prototype, "search", null);
__decorate([
    (0, common_1.Get)('settings'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SiteController.prototype, "settings", null);
__decorate([
    (0, common_1.Get)('menus'),
    __param(0, (0, common_1.Query)('location')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], SiteController.prototype, "getMenus", null);
__decorate([
    (0, common_1.Get)('sitemap.xml'),
    __param(0, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], SiteController.prototype, "sitemap", null);
__decorate([
    (0, common_1.Post)('webhooks/sitemap'),
    (0, common_1.Header)('Content-Type', 'application/json'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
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
    (0, common_1.Get)('articles/:slug/comments'),
    __param(0, (0, common_1.Param)('slug')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], SiteController.prototype, "getArticleComments", null);
__decorate([
    (0, common_1.Post)('articles/:slug/comments'),
    (0, common_1.HttpCode)(201),
    __param(0, (0, common_1.Param)('slug')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], SiteController.prototype, "postArticleComment", null);
__decorate([
    (0, common_1.All)('*'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], SiteController.prototype, "notFound", null);
exports.SiteController = SiteController = SiteController_1 = __decorate([
    (0, common_1.Controller)('api/v1'),
    __metadata("design:paramtypes", [api_service_1.ApiService,
        config_1.ConfigService])
], SiteController);
//# sourceMappingURL=site.controller.js.map