"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SeoService = void 0;
const common_1 = require("@nestjs/common");
let SeoService = class SeoService {
    buildMetaTags(meta, siteUrl = '') {
        const tags = [];
        tags.push(`<title>${this.escape(meta.title)}</title>`);
        if (meta.description) {
            tags.push(`<meta name="description" content="${this.escape(meta.description)}" />`);
        }
        if (meta.keywords) {
            tags.push(`<meta name="keywords" content="${this.escape(meta.keywords)}" />`);
        }
        tags.push(`<meta name="robots" content="index, follow, max-image-preview:large" />`);
        tags.push(`<link rel="canonical" href="${meta.canonicalUrl || siteUrl}" />`);
        tags.push(`<meta property="og:title" content="${this.escape(meta.title)}" />`);
        tags.push(`<meta property="og:description" content="${this.escape(meta.description || '')}" />`);
        tags.push(`<meta property="og:type" content="${meta.ogType || 'article'}" />`);
        tags.push(`<meta property="og:url" content="${meta.canonicalUrl || siteUrl}" />`);
        tags.push(`<meta property="og:site_name" content="${this.escape(meta.siteName || '')}" />`);
        tags.push(`<meta property="og:locale" content="fa_IR" />`);
        if (meta.ogImage) {
            tags.push(`<meta property="og:image" content="${meta.ogImage}" />`);
        }
        tags.push(`<meta name="twitter:card" content="summary_large_image" />`);
        tags.push(`<meta name="twitter:title" content="${this.escape(meta.title)}" />`);
        if (meta.description) {
            tags.push(`<meta name="twitter:description" content="${this.escape(meta.description)}" />`);
        }
        if (meta.ogImage) {
            tags.push(`<meta name="twitter:image" content="${meta.ogImage}" />`);
        }
        if (meta.schemaMarkup) {
            tags.push(`<script type="application/ld+json">${JSON.stringify(meta.schemaMarkup)}</script>`);
        }
        else {
            const defaultSchema = {
                '@context': 'https://schema.org',
                '@type': 'Article',
                headline: meta.title,
                description: meta.description,
                image: meta.ogImage,
                author: {
                    '@type': 'Organization',
                    name: meta.siteName,
                },
                publisher: {
                    '@type': 'Organization',
                    name: meta.siteName,
                },
                datePublished: new Date().toISOString(),
            };
            tags.push(`<script type="application/ld+json">${JSON.stringify(defaultSchema)}</script>`);
        }
        return tags.join('\n    ');
    }
    escape(str) {
        return (str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }
};
exports.SeoService = SeoService;
exports.SeoService = SeoService = __decorate([
    (0, common_1.Injectable)()
], SeoService);
//# sourceMappingURL=seo.service.js.map