import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { authApi, type LoginInput, type RegisterInput } from "@/features/auth/api";
import { apiClient, getApiErrorMessage } from "@/services/api-client";
import type { RegisterData, UserData } from "@/types/api";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

interface AuthContextValue {
  status: AuthStatus;
  user: UserData | null;
  isAuthenticated: boolean;
  login: (input: LoginInput) => Promise<UserData>;
  register: (input: RegisterInput) => Promise<RegisterData>;
  updateUser: (nextUser: UserData) => void;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<UserData | null>(null);

  const markUnauthenticated = useCallback(() => {
    apiClient.setAccessToken(null);
    setUser(null);
    setStatus("unauthenticated");
  }, []);

  const clearSession = useCallback(() => {
    markUnauthenticated();
    queryClient.clear();
  }, [markUnauthenticated, queryClient]);

  const applySession = useCallback(
    (accessToken: string, currentUser: UserData) => {
      apiClient.setAccessToken(accessToken);
      queryClient.clear();
      setUser(currentUser);
      setStatus("authenticated");
    },
    [queryClient],
  );

  const refreshSession = useCallback(async () => {
    try {
      const response = await authApi.refresh();
      applySession(response.data.access_token, response.data.user);
    } catch {
      clearSession();
    }
  }, [applySession, clearSession]);

  useEffect(() => {
    let active = true;

    const restore = async () => {
      try {
        const response = await authApi.refresh();
        if (!active) {
          return;
        }
        applySession(response.data.access_token, response.data.user);
      } catch {
        // Initial restore failures are normal for anonymous visitors. Do not
        // clear the query cache here: public queries may already be in flight
        // and clearing them would leave those pages permanently loading.
        if (active) {
          markUnauthenticated();
        }
      }
    };

    void restore();
    return () => {
      active = false;
    };
  }, [applySession, markUnauthenticated]);

  const login = useCallback(
    async (input: LoginInput) => {
      try {
        const response = await authApi.login(input);
        applySession(response.data.access_token, response.data.user);
        return response.data.user;
      } catch (error) {
        clearSession();
        throw new Error(getApiErrorMessage(error, "Unable to sign in."));
      }
    },
    [applySession, clearSession],
  );

  const register = useCallback(async (input: RegisterInput) => {
    try {
      const response = await authApi.register(input);
      return response.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Unable to create the account."));
    }
  }, []);

  const updateUser = useCallback((nextUser: UserData) => {
    setUser((currentUser) =>
      currentUser ? { ...currentUser, ...nextUser } : currentUser,
    );
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Local session state must be cleared even when revocation fails.
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const value = useMemo(
    () => ({
      status,
      user,
      isAuthenticated: status === "authenticated" && user !== null,
      login,
      register,
      updateUser,
      logout,
      refreshSession,
    }),
    [status, user, login, register, updateUser, logout, refreshSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
