/**
 * Ensures post-auth returnTo redirects only target safe in-app relative paths.
 */
export function sanitizeReturnTo(raw: string | null | undefined): string {
  if (!raw) return "/";
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return "/";
  }
  if (trimmed === "/login" || trimmed.startsWith("/login?") || trimmed === "/register") {
    return "/";
  }
  return trimmed;
}
