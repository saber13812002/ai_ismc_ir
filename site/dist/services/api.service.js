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
var ApiService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApiService = void 0;
const common_1 = require("@nestjs/common");
const axios_1 = require("@nestjs/axios");
const config_1 = require("@nestjs/config");
const rxjs_1 = require("rxjs");
let ApiService = ApiService_1 = class ApiService {
    httpService;
    configService;
    logger = new common_1.Logger(ApiService_1.name);
    baseUrl;
    constructor(httpService, configService) {
        this.httpService = httpService;
        this.configService = configService;
        this.baseUrl = this.configService.get('backendApiUrl');
    }
    async getPublishedContents(params = {}) {
        const res = await (0, rxjs_1.firstValueFrom)(this.httpService.get(`${this.baseUrl}/public/contents`, { params }));
        return res.data;
    }
    async getPublishedContent(slug) {
        const res = await (0, rxjs_1.firstValueFrom)(this.httpService.get(`${this.baseUrl}/public/contents/${slug}`));
        return res.data.data ?? res.data;
    }
    async trackView(slug) {
        try {
            await (0, rxjs_1.firstValueFrom)(this.httpService.post(`${this.baseUrl}/public/contents/${slug}/view`));
        }
        catch (e) {
            this.logger.warn(`خطا در ثبت بازدید: ${slug}`);
        }
    }
    async getSettings() {
        const res = await (0, rxjs_1.firstValueFrom)(this.httpService.get(`${this.baseUrl}/public/settings`));
        return res.data.data ?? res.data;
    }
    async getMenus(location = 'main') {
        const res = await (0, rxjs_1.firstValueFrom)(this.httpService.get(`${this.baseUrl}/public/menus`, { params: { location } }));
        return res.data.data ?? res.data;
    }
    async getCategories() {
        const res = await (0, rxjs_1.firstValueFrom)(this.httpService.get(`${this.baseUrl}/categories`, { params: { per_page: 100 } }));
        return res.data.data ?? res.data;
    }
    async getAllCategories() {
        const res = await (0, rxjs_1.firstValueFrom)(this.httpService.get(`${this.baseUrl}/public/categories`));
        return res.data.data ?? res.data;
    }
    async getTags() {
        const res = await (0, rxjs_1.firstValueFrom)(this.httpService.get(`${this.baseUrl}/tags`, { params: { per_page: 100 } }));
        return res.data.data ?? res.data;
    }
    async getCategoryBySlug(slug) {
        const res = await (0, rxjs_1.firstValueFrom)(this.httpService.get(`${this.baseUrl}/public/categories/${slug}`));
        return res.data.data ?? res.data;
    }
    async getTagBySlug(slug) {
        const res = await (0, rxjs_1.firstValueFrom)(this.httpService.get(`${this.baseUrl}/public/tags/${slug}`));
        return res.data.data ?? res.data;
    }
    async getPublishedPage(slug) {
        const res = await (0, rxjs_1.firstValueFrom)(this.httpService.get(`${this.baseUrl}/public/pages/${slug}`));
        return res.data.data ?? res.data;
    }
    async getPublishedPages(params = {}) {
        const res = await (0, rxjs_1.firstValueFrom)(this.httpService.get(`${this.baseUrl}/public/pages`, { params }));
        return res.data;
    }
    async getComments(slug) {
        const res = await (0, rxjs_1.firstValueFrom)(this.httpService.get(`${this.baseUrl}/public/contents/${slug}/comments`));
        return res.data;
    }
    async postComment(slug, payload) {
        const res = await (0, rxjs_1.firstValueFrom)(this.httpService.post(`${this.baseUrl}/public/contents/${slug}/comments`, payload));
        return res.data;
    }
    async streamStorage(path) {
        const origin = this.baseUrl.replace(/\/api\/?$/, '');
        const safePath = path.replace(/^\/+/, '');
        return (0, rxjs_1.firstValueFrom)(this.httpService.get(`${origin}/storage/${safePath}`, {
            responseType: 'stream',
            timeout: 15000,
            validateStatus: () => true,
        }));
    }
};
exports.ApiService = ApiService;
exports.ApiService = ApiService = ApiService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [axios_1.HttpService,
        config_1.ConfigService])
], ApiService);
//# sourceMappingURL=api.service.js.map