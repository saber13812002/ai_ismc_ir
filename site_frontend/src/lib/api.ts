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

const apiBaseUrl = process.env.SITE_API_URL ?? "http://localhost:3001/api/v1";

/** Server-side fetch helper with ISR. Route-level code may override revalidate. */
export async function getApi<T>(
  path: string,
  options: { revalidate?: number; searchParams?: Record<string, string | number | undefined> } = {},
): Promise<ApiEnvelope<T>> {
  const url = new URL(path.replace(/^\//, ""), `${apiBaseUrl}/`);

  for (const [key, value] of Object.entries(options.searchParams ?? {})) {
    if (value !== undefined && value !== "") url.searchParams.set(key, String(value));
  }

  const response = await fetch(url, {
    next: { revalidate: options.revalidate ?? 60 },
    headers: { Accept: "application/json" },
  });

  if (!response.ok) throw new Error(`Site API request failed: ${response.status}`);
  return response.json() as Promise<ApiEnvelope<T>>;
}
