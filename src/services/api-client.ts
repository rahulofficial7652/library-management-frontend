import { buildApiUrl } from "@/lib/env";
import { ApiClientError, type ApiErrorDTO } from "@/types/api";

export interface ApiAuthCallbacks {
  getToken: () => string | null;
  onUnauthorized: (path: string) => void;
}

const AUTH_STORAGE_TOKEN_KEY = "lms_auth_session";

let authCallbacks: ApiAuthCallbacks | null = null;

export function registerApiAuthCallbacks(callbacks: ApiAuthCallbacks | null) {
  authCallbacks = callbacks;
}

function readFallbackTokenFromStorage(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_TOKEN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { token?: unknown };
    return typeof parsed.token === "string" && parsed.token.length > 0
      ? parsed.token
      : null;
  } catch {
    return null;
  }
}

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  skipAuth?: boolean;
  suppressUnauthorizedHandler?: boolean;
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

const AUTH_PUBLIC_ENDPOINTS = new Set([
  "/api/v1/auth/loginUser",
  "/api/v1/auth/registerUser",
]);

function fallbackErrorMessage(status: number): string {
  switch (status) {
    case 400:
      return "Invalid request data.";
    case 401:
      return "Authentication required. Please sign in again.";
    case 403:
      return "You do not have permission to access this resource.";
    case 404:
      return "The requested resource was not found.";
    case 409:
      return "The request conflicts with the current resource state.";
    default:
      return status >= 500
        ? "An unexpected server error occurred. Please try again."
        : `Request failed with status ${status}.`;
  }
}

async function parseResponsePayload<T>(response: Response): Promise<T> {
  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  if (!text) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    return JSON.parse(text) as T;
  }

  const trimmed = text.trim();
  if (
    trimmed.startsWith("{") ||
    trimmed.startsWith("[") ||
    trimmed.startsWith('"')
  ) {
    try {
      return JSON.parse(trimmed) as T;
    } catch {
      return text as T;
    }
  }

  return text as T;
}

async function parseErrorResponse(response: Response): Promise<ApiClientError> {
  let dto: ApiErrorDTO | null = null;
  let plainText: string | null = null;

  try {
    const raw = await response.text();
    if (raw) {
      try {
        const parsed: unknown = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          dto = parsed as ApiErrorDTO;
        } else if (typeof parsed === "string" && parsed.trim()) {
          plainText = parsed.trim();
        }
      } catch {
        const trimmed = raw.trim();
        if (trimmed && !trimmed.startsWith("<")) {
          plainText = trimmed;
        }
      }
    }
  } catch {
    // Ignore body read failures and fall back to status-derived messages.
  }

  const message =
    (dto?.message && dto.message.trim()) ||
    plainText ||
    (dto?.error && dto.error.trim()) ||
    fallbackErrorMessage(response.status);

  return new ApiClientError({
    message,
    statusCode: dto?.statusCode ?? response.status,
    error: dto?.error,
    traceId: dto?.traceId,
    path: dto?.path,
    timeStamp: dto?.timeStamp,
  });
}

export async function apiFetch<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const {
    method = "GET",
    body,
    skipAuth = false,
    suppressUnauthorizedHandler = false,
    signal,
    headers: extraHeaders,
  } = options;

  const headers = new Headers(extraHeaders);
  headers.set("Accept", "application/json, text/plain;q=0.9");

  let serializedBody: BodyInit | undefined;
  if (body !== undefined) {
    headers.set("Content-Type", "application/json");
    serializedBody = JSON.stringify(body);
  }

  if (!skipAuth) {
    const token = authCallbacks?.getToken() ?? readFallbackTokenFromStorage();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  let response: Response;
  try {
    response = await fetch(buildApiUrl(path), {
      method,
      headers,
      body: serializedBody,
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw err;
    }
    throw new ApiClientError({
      message:
        "Unable to reach the library server. Verify NEXT_PUBLIC_API_URL, server status, and backend CORS configuration.",
      statusCode: 0,
      isNetworkError: true,
    });
  }

  if (!response.ok) {
    const apiError = await parseErrorResponse(response);
    const normalizedPath = path.split("?")[0];

    if (
      response.status === 401 &&
      !skipAuth &&
      !suppressUnauthorizedHandler &&
      !AUTH_PUBLIC_ENDPOINTS.has(normalizedPath)
    ) {
      authCallbacks?.onUnauthorized(normalizedPath);
    }

    throw apiError;
  }

  return parseResponsePayload<T>(response);
}

/**
 * Uploads raw PDF bytes directly to an S3 presigned URL without attaching the
 * backend Bearer token (S3 authorizes via the presigned URL signature).
 */
export async function uploadFileToPresignedUrl(
  presignedUrl: string,
  file: File,
  signal?: AbortSignal
): Promise<void> {
  let response: Response;
  try {
    response = await fetch(presignedUrl, {
      method: "PUT",
      headers: {
        "Content-Type": "application/pdf",
      },
      body: file,
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw err;
    }
    throw new ApiClientError({
      message:
        "Upload to storage failed due to a network or CORS error. Please try requesting a fresh upload URL.",
      statusCode: 0,
      isNetworkError: true,
    });
  }

  if (!response.ok) {
    const isLikelyExpired = response.status === 403 || response.status === 400;
    throw new ApiClientError({
      message: isLikelyExpired
        ? "Storage upload was rejected (the 10-minute upload URL may have expired). Request a new upload URL and retry."
        : `Storage upload failed with status ${response.status}.`,
      statusCode: response.status,
    });
  }
}
