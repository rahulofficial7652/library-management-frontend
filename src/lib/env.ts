export const DEFAULT_API_ORIGIN =
  process.env.NODE_ENV === "development" ? "http://localhost:8080" : "";
export const API_PREFIX = "/api/v1";

/**
 * Normalizes NEXT_PUBLIC_API_URL to an origin without trailing slashes or
 * a duplicate /api/v1 suffix so services can always prepend /api/v1.
 */
export function getApiOrigin(): string {
  const raw = process.env.NEXT_PUBLIC_API_URL?.trim();
  const base = (raw && raw.length > 0 ? raw : DEFAULT_API_ORIGIN).replace(
    /\/+$/,
    ""
  );

  if (base.endsWith(API_PREFIX)) {
    return base.slice(0, -API_PREFIX.length);
  }

  return base;
}

export function buildApiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${getApiOrigin()}${normalizedPath}`;
}