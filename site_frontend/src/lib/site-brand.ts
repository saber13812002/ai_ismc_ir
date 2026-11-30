import type { SiteSettings } from "./site-types";

/** Last-resort brand name shown when the API is unreachable or site_name is empty. */
export const FALLBACK_SITE_NAME = "مرکز مدیریت";

/**
 * Resolve the effective site name from site_settings, falling back to a
 * sensible default so the site still renders when the API is down.
 */
export function resolveSiteName(settings?: SiteSettings | null): string {
  return settings?.site_name?.trim() || FALLBACK_SITE_NAME;
}
