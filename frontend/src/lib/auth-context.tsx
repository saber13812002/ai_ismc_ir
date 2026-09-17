"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import api from "./api";

/** ذخیره توکن در localStorage + کوکی (برای proxy در سمت سرور) */
function setAuthToken(token: string | null) {
  if (token) {
    localStorage.setItem("auth_token", token);
    document.cookie = `auth_token=${token}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;
  } else {
    localStorage.removeItem("auth_token");
    document.cookie = "auth_token=; path=/; max-age=0";
  }
}

export interface User {
  id: number;
  name: string;
  username?: string | null;
  email: string;
  phone?: string | null;
  avatar?: string | null;
  status: string;
  two_factor_enabled?: boolean;
  last_login_at?: string | null;
  roles?: string[];
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (
    identifier: string,
    password: string,
    captchaToken?: string | null
  ) => Promise<LoginResult>;
  verifyTwoFactor: (userId: number, code: string) => Promise<void>;
  logout: () => Promise<void>;
  setTwoFactorEnabled: (enabled: boolean) => void;
  hasRole: (role: string | string[]) => boolean;
}

export interface LoginResult {
  requiresTwoFactor: boolean;
  userId?: number;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("auth_token");
    if (token) {
      api
        .get("/auth/me")
        .then((res) => setUser(res.data.data ?? res.data))
        .catch(() => {
          setAuthToken(null);
          localStorage.removeItem("auth_user");
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (
    identifier: string,
    password: string,
    captchaToken?: string | null
  ): Promise<LoginResult> => {
    const res = await api.post("/auth/login", {
      identifier,
      password,
      ...(captchaToken ? { captcha_token: captchaToken } : {}),
    });

    // ورود دومرحله‌ای
    if (res.data.requires_two_factor) {
      return {
        requiresTwoFactor: true,
        userId: res.data.two_factor_user_id,
      };
    }

    const { token, user: userData } = res.data;
    setAuthToken(token);
    localStorage.setItem("auth_user", JSON.stringify(userData));
    setUser(userData);
    return { requiresTwoFactor: false };
  };

  const verifyTwoFactor = async (userId: number, code: string) => {
    const res = await api.post("/auth/verify-two-factor", {
      user_id: userId,
      code,
    });
    const { token, user: userData } = res.data;
    setAuthToken(token);
    localStorage.setItem("auth_user", JSON.stringify(userData));
    setUser(userData);
  };

  const setTwoFactorEnabled = (enabled: boolean) => {
    setUser((prev) => (prev ? { ...prev, two_factor_enabled: enabled } : prev));
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // نادیده گرفتن خطا
    }
    setAuthToken(null);
    localStorage.removeItem("auth_user");
    setUser(null);
  };

  const hasRole = (role: string | string[]) => {
    if (!user?.roles) return false;
    const roles = user.roles;
    if (typeof role === "string") return roles.includes(role);
    return role.some((r) => roles.includes(r));
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, verifyTwoFactor, logout, setTwoFactorEnabled, hasRole }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth باید داخل AuthProvider استفاده شود");
  return ctx;
}
