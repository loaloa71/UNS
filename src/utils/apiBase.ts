/**
 * Resolves relative `/api/...` routes against `VITE_API_BASE_URL` when built
 * as a standalone Capacitor Android/iOS APK, while keeping relative paths on web.
 *
 * Security: API keys stay strictly on the server — only the public backend URL
 * is configured via `VITE_API_BASE_URL`.
 */
const RAW_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';
const NORMALIZED_BASE = RAW_BASE.trim().replace(/\/+$/, '');

export function resolveApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return NORMALIZED_BASE ? `${NORMALIZED_BASE}${normalizedPath}` : normalizedPath;
}
