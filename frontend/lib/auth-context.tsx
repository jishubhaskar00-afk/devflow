"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiRequest, refreshSessionSingleFlight, tokenStorage } from "@/lib/api";
import { AuthTokenResponse, AuthUser, WorkspaceSummary } from "@/types";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

interface LoginPayload {
  email: string;
  password: string;
  remember_me: boolean;
}

interface RegisterPayload {
  full_name: string;
  email: string;
  password: string;
  username?: string;
  workspace_name?: string;
}

interface AuthContextValue {
  status: AuthStatus;
  user: AuthUser | null;
  workspaces: WorkspaceSummary[];
  activeWorkspace: WorkspaceSummary | null;
  setActiveWorkspaceId: (workspaceId: string) => void;
  login: (payload: LoginPayload) => Promise<AuthTokenResponse>;
  register: (payload: RegisterPayload) => Promise<AuthTokenResponse>;
  completeOAuthSession: (payload: AuthTokenResponse) => void;
  logout: () => Promise<void>;
  refreshSessionUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceIdState] = useState<string | null>(null);

  const applySessionPayload = useCallback(
    (payload: { user: AuthUser; workspaces: WorkspaceSummary[] }) => {
      setUser(payload.user);
      setWorkspaces(payload.workspaces);

      const storedWs = tokenStorage.getWorkspaceId();
      const matched = payload.workspaces.find((w) => w.id === storedWs) || payload.workspaces[0] || null;
      if (matched) {
        tokenStorage.setWorkspaceId(matched.id);
        setActiveWorkspaceIdState(matched.id);
      } else {
        setActiveWorkspaceIdState(null);
      }
      setStatus("authenticated");
    },
    []
  );

  const bootstrapSession = useCallback(async () => {
    const access = tokenStorage.getAccessToken();
    const refresh = tokenStorage.getRefreshToken();

    if (!access && !refresh) {
      setUser(null);
      setWorkspaces([]);
      setStatus("unauthenticated");
      return;
    }

    try {
      const me = await apiRequest<{ user: AuthUser; workspaces: WorkspaceSummary[] }>("/auth/me");
      applySessionPayload(me);
    } catch {
      const refreshed = await refreshSessionSingleFlight();
      if (refreshed) {
        applySessionPayload(refreshed);
      } else {
        tokenStorage.clear();
        setUser(null);
        setWorkspaces([]);
        setStatus("unauthenticated");
      }
    }
  }, [applySessionPayload]);

  useEffect(() => {
    void bootstrapSession();
  }, [bootstrapSession]);

  const setActiveWorkspaceId = useCallback((workspaceId: string) => {
    tokenStorage.setWorkspaceId(workspaceId);
    setActiveWorkspaceIdState(workspaceId);
  }, []);

  const login = useCallback(
    async (payload: LoginPayload): Promise<AuthTokenResponse> => {
      const data = await apiRequest<AuthTokenResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify(payload),
        skipAuth: true,
      });
      tokenStorage.setTokens(data.access_token, data.refresh_token, payload.remember_me);
      applySessionPayload(data);
      return data;
    },
    [applySessionPayload]
  );

  const register = useCallback(
    async (payload: RegisterPayload): Promise<AuthTokenResponse> => {
      const data = await apiRequest<AuthTokenResponse>("/auth/register", {
        method: "POST",
        body: JSON.stringify(payload),
        skipAuth: true,
      });
      tokenStorage.setTokens(data.access_token, data.refresh_token, false);
      applySessionPayload(data);
      return data;
    },
    [applySessionPayload]
  );

  const completeOAuthSession = useCallback(
    (payload: AuthTokenResponse) => {
      tokenStorage.setTokens(payload.access_token, payload.refresh_token, true);
      applySessionPayload(payload);
    },
    [applySessionPayload]
  );

  const logout = useCallback(async () => {
    const refreshToken = tokenStorage.getRefreshToken();
    try {
      await apiRequest("/auth/logout", {
        method: "POST",
        body: JSON.stringify({ refresh_token: refreshToken }),
        skipAuth: true,
      });
    } catch {
      // Clear local session regardless of network outcome
    } finally {
      tokenStorage.clear();
      setUser(null);
      setWorkspaces([]);
      setActiveWorkspaceIdState(null);
      setStatus("unauthenticated");
    }
  }, []);

  const refreshSessionUser = useCallback(async () => {
    const me = await apiRequest<{ user: AuthUser; workspaces: WorkspaceSummary[] }>("/auth/me");
    applySessionPayload(me);
  }, [applySessionPayload]);

  const activeWorkspace = useMemo(
    () => workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0] || null,
    [workspaces, activeWorkspaceId]
  );

  return (
    <AuthContext.Provider
      value={{
        status,
        user,
        workspaces,
        activeWorkspace,
        setActiveWorkspaceId,
        login,
        register,
        completeOAuthSession,
        logout,
        refreshSessionUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
