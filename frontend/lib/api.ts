import { AuthTokenResponse } from "@/types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

const ACCESS_KEY = "devflow_access_token";
const REFRESH_KEY = "devflow_refresh_token";
const STORAGE_MODE_KEY = "devflow_remember_me";
const WORKSPACE_KEY = "devflow_workspace_id";

export class ApiError extends Error {
  status: number;
  code?: string;
  errors?: Array<{ field: string; message: string }>;

  constructor(
    message: string,
    status: number,
    code?: string,
    errors?: Array<{ field: string; message: string }>
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

function getStorage(preferPersistent?: boolean): Storage | null {
  if (typeof window === "undefined") return null;
  if (preferPersistent !== undefined) {
    return preferPersistent ? window.localStorage : window.sessionStorage;
  }
  const remembered = window.localStorage.getItem(STORAGE_MODE_KEY) === "1";
  if (remembered || window.localStorage.getItem(ACCESS_KEY)) {
    return window.localStorage;
  }
  return window.sessionStorage;
}

export const tokenStorage = {
  getAccessToken(): string | null {
    if (typeof window === "undefined") return null;
    return window.localStorage.getItem(ACCESS_KEY) || window.sessionStorage.getItem(ACCESS_KEY);
  },

  getRefreshToken(): string | null {
    if (typeof window === "undefined") return null;
    return window.localStorage.getItem(REFRESH_KEY) || window.sessionStorage.getItem(REFRESH_KEY);
  },

  getWorkspaceId(): string | null {
    if (typeof window === "undefined") return null;
    return window.localStorage.getItem(WORKSPACE_KEY);
  },

  setWorkspaceId(workspaceId: string): void {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(WORKSPACE_KEY, workspaceId);
  },

  setTokens(accessToken: string, refreshToken: string, rememberMe?: boolean): void {
    if (typeof window === "undefined") return;
    const persist =
      rememberMe !== undefined
        ? rememberMe
        : window.localStorage.getItem(STORAGE_MODE_KEY) === "1";

    window.localStorage.removeItem(ACCESS_KEY);
    window.localStorage.removeItem(REFRESH_KEY);
    window.sessionStorage.removeItem(ACCESS_KEY);
    window.sessionStorage.removeItem(REFRESH_KEY);

    if (persist) {
      window.localStorage.setItem(STORAGE_MODE_KEY, "1");
    } else {
      window.localStorage.removeItem(STORAGE_MODE_KEY);
    }

    const target = getStorage(persist);
    if (target) {
      target.setItem(ACCESS_KEY, accessToken);
      target.setItem(REFRESH_KEY, refreshToken);
    }
  },

  clear(): void {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(ACCESS_KEY);
    window.localStorage.removeItem(REFRESH_KEY);
    window.localStorage.removeItem(STORAGE_MODE_KEY);
    window.sessionStorage.removeItem(ACCESS_KEY);
    window.sessionStorage.removeItem(REFRESH_KEY);
  },
};

let inflightRefresh: Promise<AuthTokenResponse | null> | null = null;

export async function refreshSessionSingleFlight(): Promise<AuthTokenResponse | null> {
  if (inflightRefresh) {
    return inflightRefresh;
  }

  const refreshToken = tokenStorage.getRefreshToken();
  if (!refreshToken) {
    return null;
  }

  inflightRefresh = (async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });
      if (!response.ok) {
        tokenStorage.clear();
        return null;
      }
      const data = (await response.json()) as AuthTokenResponse;
      tokenStorage.setTokens(data.access_token, data.refresh_token);
      return data;
    } catch {
      return null;
    } finally {
      inflightRefresh = null;
    }
  })();

  return inflightRefresh;
}

interface RequestOptions extends RequestInit {
  skipAuth?: boolean;
  retryOnUnauthorized?: boolean;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { skipAuth = false, retryOnUnauthorized = true, headers, ...rest } = options;

  const requestHeaders = new Headers(headers);
  if (!requestHeaders.has("Content-Type") && rest.body && !(rest.body instanceof FormData)) {
    requestHeaders.set("Content-Type", "application/json");
  }

  if (!skipAuth) {
    const accessToken = tokenStorage.getAccessToken();
    if (accessToken) {
      requestHeaders.set("Authorization", `Bearer ${accessToken}`);
    }
    const workspaceId = tokenStorage.getWorkspaceId();
    if (workspaceId && !requestHeaders.has("X-Workspace-Id")) {
      requestHeaders.set("X-Workspace-Id", workspaceId);
    }
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: requestHeaders,
    });
  } catch {
    throw new ApiError(
      "Unable to reach the DevFlow API server. Please ensure the backend is running.",
      0,
      "network_error"
    );
  }

  if (response.status === 401 && !skipAuth && retryOnUnauthorized) {
    const refreshed = await refreshSessionSingleFlight();
    if (refreshed) {
      return apiRequest<T>(path, { ...options, retryOnUnauthorized: false });
    }
  }

  if (!response.ok) {
    let detail = "Request failed";
    let code: string | undefined;
    let errors: Array<{ field: string; message: string }> | undefined;
    try {
      const errBody = await response.json();
      if (typeof errBody.detail === "string") {
        detail = errBody.detail;
      } else if (Array.isArray(errBody.detail) && errBody.detail[0]?.msg) {
        detail = String(errBody.detail[0].msg);
      }
      code = errBody.code;
      errors = errBody.errors;
    } catch {
      detail = response.statusText || "Unexpected server error";
    }
    throw new ApiError(detail, response.status, code, errors);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
