"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { extractRoleFromToken, isTokenExpired } from "@/lib/jwt";
import { sanitizeReturnTo } from "@/lib/navigation";
import { registerApiAuthCallbacks } from "@/services/api-client";
import { authService } from "@/services/auth.service";
import type {
  AuthUser,
  LoginRequestDTO,
  RegisterRequestDTO,
} from "@/types/auth";

/**
 * NOTE ON CLIENT-SIDE TOKEN STORAGE:
 * The Spring Boot backend returns the JWT directly in the login/register JSON body
 * and provides neither an HttpOnly cookie flow nor a logout endpoint.
 * Accordingly, the session token is persisted client-side in localStorage so it can
 * be sent via `Authorization: Bearer <token>`. Because localStorage is readable by
 * browser scripts, XSS hygiene (strict escaping, no untrusted HTML injection, never
 * logging tokens or placing them in URLs) is essential.
 */
const AUTH_STORAGE_KEY = "lms_auth_session";

interface StoredAuthSession {
  token: string;
  id: string;
  email: string;
  userName?: string;
}

interface AuthSnapshot {
  isInitialized: boolean;
  token: string | null;
  user: AuthUser | null;
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isInitialized: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (payload: LoginRequestDTO) => Promise<AuthUser>;
  register: (payload: RegisterRequestDTO) => Promise<AuthUser>;
  logout: (options?: { redirectTo?: string; silent?: boolean }) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const SERVER_SNAPSHOT: AuthSnapshot = {
  isInitialized: false,
  token: null,
  user: null,
};

const EMPTY_CLIENT_SNAPSHOT: AuthSnapshot = {
  isInitialized: true,
  token: null,
  user: null,
};

const listeners = new Set<() => void>();
let cachedRawSession: string | null | undefined;
let cachedSnapshot: AuthSnapshot = EMPTY_CLIENT_SNAPSHOT;

function notifyAuthListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function subscribeAuthStore(listener: () => void) {
  listeners.add(listener);

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === AUTH_STORAGE_KEY) {
      cachedRawSession = undefined;
      listener();
    }
  };

  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }

  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function buildAuthUser(session: StoredAuthSession): AuthUser {
  return {
    id: session.id,
    email: session.email,
    userName: session.userName,
    role: extractRoleFromToken(session.token),
  };
}

function getClientSnapshot(): AuthSnapshot {
  if (typeof window === "undefined") {
    return SERVER_SNAPSHOT;
  }

  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
  } catch {
    raw = null;
  }

  if (raw === cachedRawSession) {
    return cachedSnapshot;
  }

  cachedRawSession = raw;
  if (!raw) {
    cachedSnapshot = EMPTY_CLIENT_SNAPSHOT;
    return cachedSnapshot;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<StoredAuthSession>;
    if (
      typeof parsed.token !== "string" ||
      typeof parsed.id !== "string" ||
      typeof parsed.email !== "string" ||
      !parsed.token ||
      isTokenExpired(parsed.token)
    ) {
      try {
        window.localStorage.removeItem(AUTH_STORAGE_KEY);
      } catch {
        // Ignore storage removal errors.
      }
      cachedRawSession = null;
      cachedSnapshot = EMPTY_CLIENT_SNAPSHOT;
      return cachedSnapshot;
    }

    const session: StoredAuthSession = {
      token: parsed.token,
      id: parsed.id,
      email: parsed.email,
      userName:
        typeof parsed.userName === "string" ? parsed.userName : undefined,
    };

    cachedSnapshot = {
      isInitialized: true,
      token: session.token,
      user: buildAuthUser(session),
    };
    return cachedSnapshot;
  } catch {
    try {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Ignore storage removal errors.
    }
    cachedRawSession = null;
    cachedSnapshot = EMPTY_CLIENT_SNAPSHOT;
    return cachedSnapshot;
  }
}

function getServerSnapshot(): AuthSnapshot {
  return SERVER_SNAPSHOT;
}

function writeStoredSession(session: StoredAuthSession | null) {
  if (typeof window === "undefined") return;
  try {
    if (!session) {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
      cachedRawSession = null;
      cachedSnapshot = EMPTY_CLIENT_SNAPSHOT;
    } else {
      const serialized = JSON.stringify(session);
      window.localStorage.setItem(AUTH_STORAGE_KEY, serialized);
      cachedRawSession = serialized;
      cachedSnapshot = {
        isInitialized: true,
        token: session.token,
        user: buildAuthUser(session),
      };
    }
  } catch {
    cachedRawSession = undefined;
    cachedSnapshot = session
      ? {
          isInitialized: true,
          token: session.token,
          user: buildAuthUser(session),
        }
      : EMPTY_CLIENT_SNAPSHOT;
  }
  notifyAuthListeners();
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const snapshot = useSyncExternalStore(
    subscribeAuthStore,
    getClientSnapshot,
    getServerSnapshot
  );

  const handlingUnauthorizedRef = useRef(false);
  const currentTokenRef = useRef<string | null>(snapshot.token);

  useEffect(() => {
    currentTokenRef.current = snapshot.token;
  }, [snapshot.token]);

  const handleUnauthorized = useCallback(() => {
    if (handlingUnauthorizedRef.current) return;
    handlingUnauthorizedRef.current = true;

    const hadToken = Boolean(currentTokenRef.current);
    currentTokenRef.current = null;
    writeStoredSession(null);

    if (typeof window !== "undefined") {
      const currentPath = `${window.location.pathname}${window.location.search}`;
      const isOnAuthRoute =
        window.location.pathname === "/login" ||
        window.location.pathname === "/register";

      if (!isOnAuthRoute) {
        if (hadToken) {
          toast.error("Your session has expired. Please sign in again.");
        } else {
          toast.error("Please sign in to continue.");
        }
        const safePath = sanitizeReturnTo(currentPath);
        const target =
          safePath === "/"
            ? "/login"
            : `/login?returnTo=${encodeURIComponent(safePath)}`;
        router.replace(target);
      }
    }

    window.setTimeout(() => {
      handlingUnauthorizedRef.current = false;
    }, 1000);
  }, [router]);

  useEffect(() => {
    registerApiAuthCallbacks({
      getToken: () => getClientSnapshot().token,
      onUnauthorized: () => handleUnauthorized(),
    });
    return () => {
      registerApiAuthCallbacks(null);
    };
  }, [handleUnauthorized]);

  const login = useCallback(async (payload: LoginRequestDTO) => {
    const response = await authService.loginUser(payload);
    const session: StoredAuthSession = {
      token: response.token,
      id: response.id,
      email: response.email,
    };
    handlingUnauthorizedRef.current = false;
    currentTokenRef.current = session.token;
    writeStoredSession(session);
    return buildAuthUser(session);
  }, []);

  const register = useCallback(async (payload: RegisterRequestDTO) => {
    const response = await authService.registerUser(payload);
    const session: StoredAuthSession = {
      token: response.token,
      id: response.id,
      email: response.email,
      userName: response.userName,
    };
    handlingUnauthorizedRef.current = false;
    currentTokenRef.current = session.token;
    writeStoredSession(session);
    return buildAuthUser(session);
  }, []);

  const logout = useCallback(
    (options?: { redirectTo?: string; silent?: boolean }) => {
      currentTokenRef.current = null;
      writeStoredSession(null);
      if (!options?.silent) {
        toast.success("Signed out.");
      }
      if (options?.redirectTo) {
        router.replace(options.redirectTo);
      }
    },
    [router]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user: snapshot.user,
      token: snapshot.token,
      isInitialized: snapshot.isInitialized,
      isAuthenticated: Boolean(snapshot.token && snapshot.user),
      isAdmin: snapshot.user?.role === "ADMIN",
      login,
      register,
      logout,
    }),
    [snapshot, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return ctx;
}
