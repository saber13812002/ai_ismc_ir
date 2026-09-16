export default () => ({
  backendApiUrl: process.env.BACKEND_API_URL || 'http://localhost:8000/api',
  /** آدرس API که مرورگر کاربر می‌بیند (نه آدرس داخلی داکر) */
  publicApiUrl: process.env.PUBLIC_API_URL || 'http://localhost:8000/api',
  /** مبداهای مجاز برای Next.js؛ چند مبدا با کاما جدا می‌شوند. */
  frontendUrl:
    process.env.FRONTEND_URL ||
    'http://localhost:3002,http://127.0.0.1:3002',
  adminUrl: process.env.ADMIN_URL || 'http://localhost:3000',
  siteUrl: process.env.SITE_URL || 'http://localhost:3002',
  port: parseInt(process.env.PORT || '3001', 10),
  sitemapSecret: process.env.SITEMAP_SECRET || '',
});
