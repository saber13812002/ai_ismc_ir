import { normalizePublicMediaPayload } from "@/lib/public-media";

export type PaginationMeta = {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
};

export type ApiEnvelope<T> = {
  data: T;
  meta?: PaginationMeta;
};

const apiBaseUrl = process.env.SITE_API_URL;

/** Next may expose a dynamic route parameter already percent-encoded. */
export function encodePathSegment(value: string) {
  try {
    return encodeURIComponent(decodeURIComponent(value));
  } catch {
    return encodeURIComponent(value);
  }
}

/** Server-side fetch helper with ISR. Route-level code may override revalidate. */
export async function getApi<T>(
  path: string,
  options: { revalidate?: number; searchParams?: Record<string, string | number | undefined>; headers?: Record<string, string> } = {},
): Promise<ApiEnvelope<T>> {
  if (!apiBaseUrl) {
    throw new Error("SITE_API_URL is not configured. Set it to the public API base URL, including /api/v1.");
  }

  const url = new URL(path.replace(/^\//, ""), `${apiBaseUrl}/`);

  for (const [key, value] of Object.entries(options.searchParams ?? {})) {
    if (value !== undefined && value !== "") url.searchParams.set(key, String(value));
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
    ...options.headers,
  };

  const response = await fetch(url, {
    // Avoid retaining a previous 404 response while Laravel routes are edited
    // locally. Production keeps ISR and is refreshed by the revalidation hook.
    ...(process.env.NODE_ENV === "development"
      ? { cache: "no-store" as const }
      : { next: { revalidate: options.revalidate ?? 60 } }),
    headers,
  });

  if (!response.ok) throw new Error(`Site API request failed: ${response.status}`);
  const payload = (await response.json()) as ApiEnvelope<T>;
  return normalizePublicMediaPayload(payload);
}
