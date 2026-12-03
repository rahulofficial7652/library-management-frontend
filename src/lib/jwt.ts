import type { UserRole } from "@/types/auth";

export interface DecodedJwtClaims {
  sub?: string;
  role?: string;
  roles?: unknown;
  authorities?: unknown;
  exp?: number;
  iat?: number;
  [key: string]: unknown;
}

function decodeBase64Url(segment: string): string | null {
  try {
    const base64 = segment.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");

    if (typeof window !== "undefined" && typeof window.atob === "function") {
      const binary = window.atob(padded);
      const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
      return new TextDecoder().decode(bytes);
    }

    return Buffer.from(padded, "base64").toString("utf-8");
  } catch {
    return null;
  }
}

/**
 * Decodes JWT payload claims on the client for display and UI routing only.
 * Server-side authorization always remains authoritative.
 */
export function decodeJwtClaims(token: string): DecodedJwtClaims | null {
  const parts = token.split(".");
  if (parts.length !== 3 || !parts[1]) {
    return null;
  }

  const json = decodeBase64Url(parts[1]);
  if (!json) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(json);
    if (parsed && typeof parsed === "object") {
      return parsed as DecodedJwtClaims;
    }
    return null;
  } catch {
    return null;
  }
}

export function normalizeRoleClaim(rawRole: unknown): UserRole | null {
  if (typeof rawRole !== "string") {
    return null;
  }
  const normalized = rawRole.trim().toUpperCase().replace(/^ROLE_/, "");
  if (normalized === "ADMIN") return "ADMIN";
  if (normalized === "USER") return "USER";
  return null;
}

export function extractRoleFromToken(token: string): UserRole | null {
  const claims = decodeJwtClaims(token);
  if (!claims) return null;

  const direct = normalizeRoleClaim(claims.role);
  if (direct) return direct;

  if (Array.isArray(claims.roles)) {
    for (const item of claims.roles) {
      const role = normalizeRoleClaim(item);
      if (role) return role;
    }
  }

  if (Array.isArray(claims.authorities)) {
    for (const item of claims.authorities) {
      if (typeof item === "string") {
        const role = normalizeRoleClaim(item);
        if (role) return role;
      } else if (
        item &&
        typeof item === "object" &&
        "authority" in item &&
        typeof (item as { authority: unknown }).authority === "string"
      ) {
        const role = normalizeRoleClaim((item as { authority: string }).authority);
        if (role) return role;
      }
    }
  }

  return null;
}

export function isTokenExpired(token: string): boolean {
  const claims = decodeJwtClaims(token);
  if (!claims) {
    return true;
  }
  if (typeof claims.exp === "number") {
    return claims.exp * 1000 <= Date.now();
  }
  return false;
}
