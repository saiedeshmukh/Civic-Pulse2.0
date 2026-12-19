/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback } from "react";

export const AuthContext = createContext();

const API_BASE = "http://localhost:5000/api/auth";

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem("token") || localStorage.getItem("civic_pulse_token"));
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("user") || localStorage.getItem("civic_pulse_user");
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    localStorage.removeItem("token");
    localStorage.removeItem("civic_pulse_token");
    localStorage.removeItem("user");
    localStorage.removeItem("civic_pulse_user");
  }, []);

  useEffect(() => {
    const verifyToken = async () => {
      const storedToken = localStorage.getItem("token") || localStorage.getItem("civic_pulse_token");
      if (!storedToken) {
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`${API_BASE}/me`, {
          headers: {
            Authorization: `Bearer ${storedToken}`
          }
        });

        if (response.ok) {
          const userData = await response.json();
          setUser(userData);
          localStorage.setItem("user", JSON.stringify(userData));
          localStorage.setItem("civic_pulse_user", JSON.stringify(userData));
        } else {
          logout();
        }
      } catch (err) {
        console.error("Auth verification failed:", err);
      } finally {
        setLoading(false);
      }
    };

    verifyToken();
  }, [logout]);

  const login = async (arg1, arg2) => {
    // If called with (userData, token)
    if (typeof arg1 === "object" && typeof arg2 === "string") {
      setUser(arg1);
      setToken(arg2);
      localStorage.setItem("user", JSON.stringify(arg1));
      localStorage.setItem("civic_pulse_user", JSON.stringify(arg1));
      localStorage.setItem("token", arg2);
      localStorage.setItem("civic_pulse_token", arg2);
      return { user: arg1, token: arg2 };
    }

    // Otherwise called with (email, password)
    const email = arg1;
    const password = arg2;

    const response = await fetch(`${API_BASE}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to log in");
    }

    setToken(data.token);
    setUser(data.user);
    localStorage.setItem("token", data.token);
    localStorage.setItem("civic_pulse_token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));
    localStorage.setItem("civic_pulse_user", JSON.stringify(data.user));
    return data;
  };

  const register = async (name, email, password, ward) => {
    const response = await fetch(`${API_BASE}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, ward })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to register");
    }

    setToken(data.token);
    setUser(data.user);
    localStorage.setItem("token", data.token);
    localStorage.setItem("civic_pulse_token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));
    localStorage.setItem("civic_pulse_user", JSON.stringify(data.user));
    return data;
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        loading,
        login,
        register,
        logout,
        isAuthenticated: !!user
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);