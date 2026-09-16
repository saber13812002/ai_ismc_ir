"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = () => ({
    backendApiUrl: process.env.BACKEND_API_URL || 'http://localhost:8000/api',
    publicApiUrl: process.env.PUBLIC_API_URL || 'http://localhost:8000/api',
    frontendUrl: process.env.FRONTEND_URL ||
        'http://localhost:3002,http://127.0.0.1:3002',
    adminUrl: process.env.ADMIN_URL || 'http://localhost:3000',
    siteUrl: process.env.SITE_URL || 'http://localhost:3002',
    port: parseInt(process.env.PORT || '3001', 10),
    sitemapSecret: process.env.SITEMAP_SECRET || '',
});
//# sourceMappingURL=configuration.js.map