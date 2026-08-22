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
export declare class SeoService {
    buildMetaTags(meta: SeoMeta, siteUrl?: string): string;
    private escape;
}
