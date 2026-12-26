/**
 * Media URLs stored by the CMS can contain the internal Docker host
 * (for example http://nginx:8000/storage/covers/...). The browser cannot
 * resolve that host. Nginx serves /storage/ on the public site instead.
 *
 * Only rewrite /storage/ URLs from known private hosts. Unrelated external
 * media, data URLs and ordinary links must remain untouched.
 */
const PRIVATE_MEDIA_HOSTS = new Set([
  "nginx",
  "cms_nginx",
  "backend",
  "localhost",
  "127.0.0.1",
  "0.0.0.0",
]);

const MEDIA_FIELDS = new Set([
  "cover_image",
  "image",
  "logo",
  "default_cover_image",
  "favicon",
  "og_image",
  "avatar",
  "thumbnail_url",
  "original_url",
  "url", // limit this field to values whose URL path begins with /storage/
]);

export function normalizePublicMediaUrl(value: string): string {
  if (!value) return value;
  if (value.startsWith("/storage/")) return value;

  try {
    const parsed = new URL(value);
    if (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      PRIVATE_MEDIA_HOSTS.has(parsed.hostname.toLowerCase()) &&
      parsed.pathname.startsWith("/storage/")
    ) {
      return `${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
  } catch {
    // Relative URLs and non-URL strings should not be modified.
  }
  return value;
}

/** Also fix historical image URLs embedded inside rich-text article HTML. */
export function normalizeArticleHtml(html: string): string {
  // First, normalize media URLs
  let result = html.replace(
    /https?:\/\/(?:nginx|cms_nginx|backend|localhost|127\.0\.0\.1|0\.0\.0\.0)(?::\d+)?(?=\/storage\/)/gi,
    "",
  );
  
  // Fix &nbsp; causing mid-word breaks in Persian text
  // Replace &nbsp; with regular space and add word-joiner for Persian characters
  result = result.replace(/&nbsp;/g, ' ');
  
  // Wrap Latin sequences (especially Q.ANT patterns) in span for proper font rendering
  // This ensures Latin characters use the correct font and don't break mid-word
  result = result.replace(
    /\b([A-Z]\.[A-Z]{2,})\b/g,
    '<span class="ltr-inline" dir="ltr">$1</span>'
  );
  
  return result;
}

/** Normalize media fields at the public API boundary (SSR, metadata and UI). */
export function normalizePublicMediaPayload<T>(payload: T): T {
  function visit(value: unknown): unknown {
    if (Array.isArray(value)) return value.map(visit);
    if (value === null || typeof value !== "object") return value;

    return Object.fromEntries(
      Object.entries(value).map(([key, field]) => {
        if (typeof field === "string" && MEDIA_FIELDS.has(key)) {
          return [key, normalizePublicMediaUrl(field)];
        }
        if (key === "body" && typeof field === "string") {
          return [key, normalizeArticleHtml(field)];
        }
        return [key, visit(field)];
      }),
    );
  }
  return visit(payload) as T;
}
