"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  avatar: string | null;
  /** شماره موبایل (برای فلوِ اطلاع‌رسانی انتشار خدمات — 2026-12-31) */
  phone?: string | null;
}

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean; // true until first mount completes (SSR safety)
}

interface AuthContextValue extends AuthState {
  login: (token: string, user: AuthUser) => void;
  logout: () => void;
  getToken: () => string | null;
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

const TOKEN_KEYS = ["auth_token", "token", "access_token"] as const;
const USER_KEY = "auth_user";

function readTokenFromStorage(): string | null {
  for (const key of TOKEN_KEYS) {
    const val = localStorage.getItem(key);
    if (val) return val;
  }
  return null;
}

function readUserFromStorage(): AuthUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

function persistToStorage(token: string, user: AuthUser): void {
  // Write to all token keys so every consumer (article-comments, etc.) works
  localStorage.setItem("token", token);
  localStorage.setItem("auth_token", token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

function clearStorage(): void {
  localStorage.removeItem("token");
  localStorage.removeItem("auth_token");
  localStorage.removeItem("access_token");
  localStorage.removeItem(USER_KEY);
}

/* ------------------------------------------------------------------ */
/*  Context                                                            */
/* ------------------------------------------------------------------ */

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/* ------------------------------------------------------------------ */
/*  Provider                                                           */
/* ------------------------------------------------------------------ */

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    token: null,
    isLoading: true,
  });

  /* ---- Initialise from localStorage on mount (client-only) -------- */
  useEffect(() => {
    const token = readTokenFromStorage();
    const user = readUserFromStorage();

    if (!token) {
      setState({ user: null, token: null, isLoading: false });
      return;
    }

    // Token exists — use cached user or fetch from API
    if (user) {
      setState({ user, token, isLoading: false });
      return;
    }

    // No cached user but token exists → fetch /auth/me
    fetch(`${BACKEND_URL}/api/v1/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data) => {
        const fetchedUser: AuthUser = {
          id: data.id ?? data.user?.id,
          name: data.name ?? data.user?.name,
          email: data.email ?? data.user?.email,
          avatar: data.avatar ?? data.user?.avatar ?? null,
          phone: data.phone ?? data.user?.phone ?? null,
        };
        localStorage.setItem(USER_KEY, JSON.stringify(fetchedUser));
        setState({ user: fetchedUser, token, isLoading: false });
      })
      .catch(() => {
        // Token is invalid or request failed — clear everything
        clearStorage();
        setState({ user: null, token: null, isLoading: false });
      });
  }, []);

  /* ---- Listen for "auth-change" custom events --------------------- */
  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent).detail as
        | { user?: AuthUser; token?: string }
        | undefined;

      if (!detail) return;

      // Determine the token: prefer the one in the event, fall back to storage
      const token = detail.token ?? readTokenFromStorage();
      const user = detail.user ?? null;

      if (user && token) {
        persistToStorage(token, user);
        setState({ user, token, isLoading: false });
      } else if (!user) {
        // Login event with null user = logout
        clearStorage();
        setState({ user: null, token: null, isLoading: false });
      } else {
        // User provided but no token yet — keep existing token
        setState({ user, token, isLoading: false });
      }
    };

    window.addEventListener("auth-change", handler);
    return () => window.removeEventListener("auth-change", handler);
  }, []);

  /* ---- Exposed methods -------------------------------------------- */

  const login = useCallback((token: string, user: AuthUser) => {
    persistToStorage(token, user);
    setState({ user, token, isLoading: false });

    // Notify any other listeners
    window.dispatchEvent(
      new CustomEvent("auth-change", { detail: { user, token } })
    );
  }, []);

  const logout = useCallback(() => {
    clearStorage();
    setState({ user: null, token: null, isLoading: false });

    window.dispatchEvent(
      new CustomEvent("auth-change", { detail: { user: null } })
    );
  }, []);

  const getToken = useCallback(() => {
    // Read directly from state first, fall back to localStorage
    return state.token ?? readTokenFromStorage();
  }, [state.token]);

  /* ---- Provide context -------------------------------------------- */

  return (
    <AuthContext.Provider value={{ ...state, login, logout, getToken }}>
      {children}
    </AuthContext.Provider>
  );
}

/* ------------------------------------------------------------------ */
/*  Hook                                                               */
/* ------------------------------------------------------------------ */

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an <AuthProvider>");
  }
  return ctx;
}