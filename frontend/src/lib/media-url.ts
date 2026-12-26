/**
 * Media URL normalization for the admin panel.
 *
 * The backend stores URLs using the internal Docker hostname
 * (e.g. http://nginx:8000/storage/covers/...).  These are not reachable
 * from the browser.  We convert any private-host /storage/ URL to a
 * relative path so it can be resolved against the correct origin.
 *
 * For previews, the public site origin (NEXT_PUBLIC_SITE_URL) is used
 * because storage files are served from the public site domain, not
 * the admin panel domain.
 */

/** Public site origin for media previews. Falls back to window.location.origin. */
export function getSiteOrigin(): string {
  // NEXT_PUBLIC_SITE_URL is inlined at build time by Next.js
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  }
  // Fallback for development or when env var is not set
  if (typeof window !== "undefined") {
    return window.location.origin;
  }
  return "https://ai.ismc.ir";
}

const PRIVATE_MEDIA_HOSTS = new Set([
  "nginx",
  "cms_nginx",
  "backend",
  "localhost",
  "127.0.0.1",
  "0.0.0.0",
]);

/**
 * Convert an internal Docker media URL to a relative path.
 * e.g. "http://nginx:8000/storage/covers/abc/image.webp" → "/storage/covers/abc/image.webp"
 *
 * Already-relative or public URLs are returned unchanged.
 */
export function toRelativeMediaUrl(value: string): string {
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
    // Not a URL — return as-is
  }
  return value;
}

/**
 * Build a full public URL for previewing a media item.
 * Uses the public site origin (NEXT_PUBLIC_SITE_URL) so images load
 * correctly from the public domain, not the admin panel domain.
 *
 * e.g. toPreviewUrl("/storage/covers/abc/image.webp")
 *   → "https://ai.ismc.ir/storage/covers/abc/image.webp"
 *
 * Relative URLs are resolved against the site origin.
 * Absolute URLs with non-private hosts are returned unchanged.
 */
export function toPreviewUrl(value: string | null): string | null {
  if (!value) return null;

  const siteOrigin = getSiteOrigin();

  // Already a full absolute URL (non-private host) — use as-is
  if (value.startsWith("http://") || value.startsWith("https://")) {
    try {
      const parsed = new URL(value);
      if (!PRIVATE_MEDIA_HOSTS.has(parsed.hostname.toLowerCase())) {
        return value;
      }
      // Private host — extract relative path and resolve against site origin
      return `${siteOrigin}${parsed.pathname}${parsed.search}${parsed.hash}`;
    } catch {
      return value;
    }
  }

  // Already relative — resolve against site origin
  if (value.startsWith("/")) {
    return `${siteOrigin}${value}`;
  }

  return value;
}