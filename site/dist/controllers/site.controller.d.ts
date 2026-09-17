import type { Response } from 'express';
import { ConfigService } from '@nestjs/config';
import { ApiService } from '../services/api.service';
export declare class SiteController {
    private readonly apiService;
    private readonly configService;
    private readonly cacheTtlMs;
    private readonly sitemapCacheTtl;
    private readonly logger;
    private readonly siteUrl;
    private cachedSettings;
    private menus;
    private settingsLoadedAt;
    private menusLoadedAt;
    private sitemapCache;
    constructor(apiService: ApiService, configService: ConfigService);
    home(page?: string, search?: string, categoryId?: string, tagId?: string, type?: string): Promise<{
        data: {
            contents: any;
            categories: any;
            tags: any;
            featured: any;
            settings: any;
            home: {
                hero_content: any;
                featured_categories: any;
            };
            menus: any;
            filters: {
                search: string;
                category_id: string;
                tag_id: string;
                type: string;
            };
        };
        meta: any;
    }>;
    articles(page?: string): Promise<{
        data: any;
        meta: any;
    }>;
    article(slug: string): Promise<{
        data: any;
    }>;
    trackArticleView(slug: string): Promise<{
        data: {
            slug: string;
            tracked: boolean;
        };
    }>;
    page(slug: string): Promise<{
        data: any;
    }>;
    categories(): Promise<{
        data: any;
    }>;
    category(slug: string, page?: string): Promise<{
        data: {
            category: any;
            contents: any;
        };
        meta: any;
    }>;
    tag(slug: string, page?: string): Promise<{
        data: {
            tag: any;
            contents: any;
        };
        meta: any;
    }>;
    search(q?: string, page?: string): Promise<{
        data: {
            query: string;
            contents: any;
        };
        meta: any;
    }>;
    settings(): Promise<{
        data: any;
    }>;
    getMenus(location?: string): Promise<{
        data: any;
    }>;
    sitemap(res: Response): Promise<void>;
    webhookSitemap(body: {
        secret?: string;
        action?: string;
    }): Promise<{
        data: {
            action: string;
            updatedAt: string;
        };
    }>;
    robots(res: Response): void;
    private getCachedSettings;
    private getCachedMenus;
    private refreshSitemap;
    getArticleComments(slug: string): Promise<any>;
    postArticleComment(slug: string, body: {
        name?: string;
        email?: string;
        body?: string;
    }): Promise<any>;
    notFound(): void;
}
