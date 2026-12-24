import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { fetchProfile, loginUser, logoutUser, registerUser } from "../api/auth.js";
import {
  clearStoredTokens,
  getStoredTokens,
  setStoredTokens,
} from "../api/client.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const hydrateSession = useCallback(async () => {
    const tokens = getStoredTokens();
    if (!tokens?.access) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const profile = await fetchProfile();
      setUser(profile.user);
    } catch {
      clearStoredTokens();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    hydrateSession();
  }, [hydrateSession]);

  useEffect(() => {
    const handleExpired = () => {
      setUser(null);
    };
    window.addEventListener("crb:auth-expired", handleExpired);
    return () => window.removeEventListener("crb:auth-expired", handleExpired);
  }, []);

  const login = useCallback(async (credentials) => {
    const data = await loginUser(credentials);
    setStoredTokens({ access: data.access, refresh: data.refresh });
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await registerUser(payload);
    setStoredTokens({ access: data.access, refresh: data.refresh });
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    const tokens = getStoredTokens();
    try {
      if (tokens?.refresh) {
        await logoutUser(tokens.refresh);
      }
    } catch {
      // Ignore logout network/token errors so local session still clears cleanly.
    } finally {
      clearStoredTokens();
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        loading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
