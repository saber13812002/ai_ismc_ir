import type { NextConfig } from "next";

const siteApiUrl = process.env.SITE_API_URL || "http://localhost:3001/api/v1";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination: `${siteApiUrl.replace(/\/$/, "")}/:path*`,
      },
      {
        source: "/api/auth/google/onetap",
        destination: `${siteApiUrl.replace(/\/$/, "")}/auth/google/onetap`,
      },
    ];
  },
};

export default nextConfig;
