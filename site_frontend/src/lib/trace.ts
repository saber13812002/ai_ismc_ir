/**
 * Lightweight auth trace helper for client-side event reporting.
 * Only sends events when AUTH_TRACE_ENABLED is true (checked server-side).
 */

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "";

export function sendTraceEvent(
  event: string,
  opts?: { trace_id?: string; slug?: string; status?: string; meta?: Record<string, unknown> }
): void {
  if (typeof window === "undefined") return;

  // Fire-and-forget — never block the UI
  fetch(`${BACKEND_URL}/api/_trace/client`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      event,
      trace_id: opts?.trace_id || null,
      slug: opts?.slug || null,
      status: opts?.status || null,
      meta: opts?.meta || null,
    }),
  }).catch(() => {
    // Silently ignore — tracing must never break UX
  });
}