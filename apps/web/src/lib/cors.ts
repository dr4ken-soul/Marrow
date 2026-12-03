/**
 * Cross-origin support for the API surface read by the Kiro Crew App.
 *
 * The Crew App runs inside the Kiro Crew desktop shell, whose origin scheme is
 * not a normal web origin (`app://`, `file://`, or `null` for a sandboxed
 * frame). The browser therefore sends no usable `Origin` header for those
 * clients, and an origin allowlist would block every real request.
 *
 * The routes that use these headers expose **public telemetry only**: compiled
 * run summaries, drift reports, and Crew notifications. They contain no
 * secrets, no session cookies, and no berth specimen state, so a wildcard
 * origin is safe here. Nothing that can change state (`/api/compile` POST and
 * DELETE, `/api/runs/[id]/execute`) may use this helper: those routes stay
 * same-origin so no third-party page can drive a compile or approve a guarded
 * action.
 */

export const MARROW_CORS_HEADERS: Record<string, string> = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'content-type, accept',
  'access-control-max-age': '600',
};

/**
 * Preflight response for the read-only public API.
 *
 * The Crew App posts to these routes from a `null` origin, so the preflight
 * request must succeed without an allowlist.
 */
export function corsPreflight(): Response {
  return new Response(null, {
    status: 204,
    headers: { ...MARROW_CORS_HEADERS, 'content-length': '0' },
  });
}

/** Merge the CORS headers into an existing response header object. */
export function withCors(headers: HeadersInit = {}): Headers {
  const merged = new Headers(headers);
  for (const [key, value] of Object.entries(MARROW_CORS_HEADERS)) {
    merged.set(key, value);
  }
  return merged;
}
