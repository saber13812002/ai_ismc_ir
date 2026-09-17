import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  // در این ساختار چندپوشه‌ای (backend/frontend/site)، Next.js ریشه پروژه را
  // اشتباه تشخیص می‌دهد (به‌خاطر چند پوشه .git). این تنظیم ریشه واقعی فرانت‌اند
  // را مشخص می‌کند تا proxy.ts و package-lock.json به‌درستی شناسایی شوند.
  turbopack: {
    root: path.join(__dirname),
  },
  // اجازه دسترسی dev از این origins (مثلاً محیط preview با Host متفاوت)
  allowedDevOrigins: ["127.0.0.1", "localhost"],
};

export default nextConfig;
