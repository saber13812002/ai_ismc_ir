import type { NextConfig } from "next";
import path from "path";

// API که مرورگر با آن صحبت می‌کند. همیشه relative به origin فعلی است (یعنی
// /api/...) و در سمت سرور با rewrite به بک‌اند داخلی فوروارد می‌شود؛ بنابراین
// هیچ IP داخلی در JS bake نمی‌شود.
//
// مقصد rewrite فقط در سمت سرور استفاده می‌شود (NEVER_PUBLIC) و در BUILD بسته
// می‌شود. پیش‌فرض‌ها:
//   - داخل Docker (تولید):  http://nginx:8000/api  ← با build ARG تنظیم می‌شود
//   - توسعهٔ محلی:          http://localhost:8000/api (یا API_PROXY_URL در .env.local)
const apiProxyUrl =
  process.env.API_PROXY_URL || "http://localhost:8000/api";

const nextConfig: NextConfig = {
  // در این ساختار چندپوشه‌ای (backend/frontend/site)، Next.js ریشه پروژه را
  // اشتباه تشخیص می‌دهد (به‌خاطر چند پوشه .git). این تنظیم ریشه واقعی فرانت‌اند
  // را مشخص می‌کند تا proxy.ts و package-lock.json به‌درستی شناسایی شوند.
  turbopack: {
    root: path.join(__dirname),
  },
  // اجازه دسترسی dev از این origins (مثلا‌ً محیط preview با Host متفاوت)
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${apiProxyUrl.replace(/\/$/, "")}/:path*`,
      },
    ];
  },
};

export default nextConfig;
