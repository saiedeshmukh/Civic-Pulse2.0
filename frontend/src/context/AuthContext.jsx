"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, getStoredToken, setStoredToken, setUnauthorizedHandler } from "@/lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionMessage, setSessionMessage] = useState("");

  const logout = useCallback((message = "") => {
    setStoredToken(null);
    setUser(null);
    if (typeof window !== "undefined") {
      localStorage.removeItem("civic_pulse_user");
    }
    setSessionMessage(message);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler((msg) => {
      const hadToken = Boolean(getStoredToken());
      if (hadToken) {
        logout(msg || "Your session expired. Please sign in again.");
      }
    });
  }, [logout]);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }

    try {
      const res = await api.get("/auth/me");
      if (res?.user) {
        setUser(res.user);
        localStorage.setItem("civic_pulse_user", JSON.stringify(res.user));
        return res.user;
      }
    } catch {
      logout();
    } finally {
      setLoading(false);
    }
    return null;
  }, [logout]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const clearSessionMessage = useCallback(() => setSessionMessage(""), []);

  const login = useCallback(async (email, password) => {
    setSessionMessage("");
    const res = await api.post("/auth/login", { email, password }, { auth: false });
    setStoredToken(res.token);
    setUser(res.user);
    localStorage.setItem("civic_pulse_user", JSON.stringify(res.user));
    return res.user;
  }, []);

  const register = useCallback(async (payload) => {
    setSessionMessage("");
    const res = await api.post("/auth/register", payload, { auth: false });
    setStoredToken(res.token);
    setUser(res.user);
    localStorage.setItem("civic_pulse_user", JSON.stringify(res.user));
    return res.user;
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const res = await api.patch("/auth/profile", payload);
    setUser(res.user);
    localStorage.setItem("civic_pulse_user", JSON.stringify(res.user));
    return res.user;
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      sessionMessage,
      clearSessionMessage,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
      refreshUser,
      updateProfile
    }),
    [user, loading, sessionMessage, clearSessionMessage, login, register, logout, refreshUser, updateProfile]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
