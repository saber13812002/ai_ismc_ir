import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
export declare class ApiService {
    private httpService;
    private configService;
    private readonly logger;
    private readonly baseUrl;
    constructor(httpService: HttpService, configService: ConfigService);
    getPublishedContents(params?: Record<string, any>): Promise<any>;
    getPublishedContent(slug: string): Promise<any>;
    trackView(slug: string): Promise<void>;
    getSettings(): Promise<any>;
    getMenus(location?: string): Promise<any>;
    getCategories(): Promise<any>;
    getAllCategories(): Promise<any>;
    getTags(): Promise<any>;
    getCategoryBySlug(slug: string): Promise<any>;
    getTagBySlug(slug: string): Promise<any>;
    getPublishedPage(slug: string): Promise<any>;
    getPublishedPages(params?: Record<string, any>): Promise<any>;
    getComments(slug: string): Promise<any>;
    postComment(slug: string, payload: {
        name: string;
        email?: string;
        body: string;
    }): Promise<any>;
    streamStorage(path: string): Promise<import("axios").AxiosResponse<any, any, {}, any>>;
}
