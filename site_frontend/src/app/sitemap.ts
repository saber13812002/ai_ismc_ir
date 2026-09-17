import type { MetadataRoute } from "next";
import { getApi } from "@/lib/api";
import type { Article, HomePayload } from "@/lib/site-types";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://shahrbano.ir";

  let articles: Article[] = [];
  let categories: HomePayload["categories"] = [];

  try {
    const [articlesRes, homeRes] = await Promise.all([
      getApi<Article[]>("/articles", { revalidate: 3600 }),
      getApi<HomePayload>("/home", { revalidate: 3600 }),
    ]);
    articles = Array.isArray(articlesRes.data) ? articlesRes.data : [];
    categories = homeRes.data?.categories || [];
  } catch {
    // Fallback if API is unreachable during build
  }

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/articles`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/bookmarks`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.3,
    },
  ];

  const articleRoutes: MetadataRoute.Sitemap = articles.map((article) => ({
    url: `${baseUrl}/articles/${article.slug}`,
    lastModified: article.published_at ? new Date(article.published_at) : new Date(),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const categoryRoutes: MetadataRoute.Sitemap = categories.map((category) => ({
    url: `${baseUrl}/categories/${category.slug}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...articleRoutes, ...categoryRoutes];
}
