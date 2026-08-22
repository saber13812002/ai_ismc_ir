import { Injectable } from '@nestjs/common';

export interface SeoMeta {
  title: string;
  description: string;
  canonicalUrl?: string;
  ogImage?: string;
  ogType?: string;
  keywords?: string;
  siteName?: string;
  schemaMarkup?: any;
}

@Injectable()
export class SeoService {
  buildMetaTags(meta: SeoMeta, siteUrl: string = ''): string {
    const tags: string[] = [];

    // عنوان
    tags.push(`<title>${this.escape(meta.title)}</title>`);

    // توضیحات
    if (meta.description) {
      tags.push(`<meta name="description" content="${this.escape(meta.description)}" />`);
    }

    // کلیدواژه‌ها
    if (meta.keywords) {
      tags.push(`<meta name="keywords" content="${this.escape(meta.keywords)}" />`);
    }

    // robots
    tags.push(`<meta name="robots" content="index, follow, max-image-preview:large" />`);

    // canonical
    tags.push(`<link rel="canonical" href="${meta.canonicalUrl || siteUrl}" />`);

    // Open Graph
    tags.push(`<meta property="og:title" content="${this.escape(meta.title)}" />`);
    tags.push(`<meta property="og:description" content="${this.escape(meta.description || '')}" />`);
    tags.push(`<meta property="og:type" content="${meta.ogType || 'article'}" />`);
    tags.push(`<meta property="og:url" content="${meta.canonicalUrl || siteUrl}" />`);
    tags.push(`<meta property="og:site_name" content="${this.escape(meta.siteName || '')}" />`);
    tags.push(`<meta property="og:locale" content="fa_IR" />`);
    if (meta.ogImage) {
      tags.push(`<meta property="og:image" content="${meta.ogImage}" />`);
    }

    // Twitter Card
    tags.push(`<meta name="twitter:card" content="summary_large_image" />`);
    tags.push(`<meta name="twitter:title" content="${this.escape(meta.title)}" />`);
    if (meta.description) {
      tags.push(`<meta name="twitter:description" content="${this.escape(meta.description)}" />`);
    }
    if (meta.ogImage) {
      tags.push(`<meta name="twitter:image" content="${meta.ogImage}" />`);
    }

    // JSON-LD Schema
    if (meta.schemaMarkup) {
      tags.push(`<script type="application/ld+json">${JSON.stringify(meta.schemaMarkup)}</script>`);
    } else {
      // Schema پیش‌فرض برای مقاله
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

  private escape(str: string): string {
    return (str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}
