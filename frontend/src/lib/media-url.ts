/**
 * Media URL normalization for the admin panel.
 *
 * The backend stores URLs using the internal Docker hostname
 * (e.g. http://nginx:8000/storage/covers/...).  These are not reachable
 * from the browser.  Nginx on the admin panel proxies /storage/ to the
 * backend storage, so we convert any private-host /storage/ URL to a
 * relative path.  This value is also sent back to the API so that
 * future loads don't need re-conversion.
 */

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
 * Build a full public URL for previewing a media item on a specific origin.
 * e.g. toPreviewUrl("/storage/covers/abc/image.webp", "https://admin.ai.ismc.ir")
 *   → "https://admin.ai.ismc.ir/storage/covers/abc/image.webp"
 *
 * Relative URLs are resolved against the given origin.
 * Absolute URLs are returned unchanged.
 */
export function toPreviewUrl(
  value: string | null,
  origin: string
): string | null {
  if (!value) return null;

  // Already a full absolute URL (non-private host) — use as-is
  if (value.startsWith("http://") || value.startsWith("https://")) {
    try {
      const parsed = new URL(value);
      if (!PRIVATE_MEDIA_HOSTS.has(parsed.hostname.toLowerCase())) {
        return value;
      }
      // Private host — extract relative path and resolve against origin
      return `${origin}${parsed.pathname}${parsed.search}${parsed.hash}`;
    } catch {
      return value;
    }
  }

  // Already relative
  if (value.startsWith("/")) {
    return `${origin}${value}`;
  }

  return value;
}