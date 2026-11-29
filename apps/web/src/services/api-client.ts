function requireEnvironmentValue(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`${name} must be configured in the frontend environment`);
  }
  return value;
}

export const API_BASE_URL = requireEnvironmentValue(
  "VITE_API_BASE_URL",
  import.meta.env.VITE_API_BASE_URL,
);

export const CSRF_COOKIE_NAME = requireEnvironmentValue(
  "VITE_CSRF_COOKIE_NAME",
  import.meta.env.VITE_CSRF_COOKIE_NAME,
);

export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: ApiErrorDetail[];

  constructor(
    status: number,
    code: string,
    message: string,
    details: ApiErrorDetail[] = [],
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface RequestOptions {
  authenticated?: boolean;
  withCredentials?: boolean;
  csrf?: boolean;
  responseType?: "json" | "blob";
}

export function readCsrfToken(): string | null {
  if (typeof document === "undefined") {
    return null;
  }

  const prefix = `${CSRF_COOKIE_NAME}=`;
  const entry = document.cookie
    .split(";")
    .map((value) => value.trim())
    .find((value) => value.startsWith(prefix));

  return entry ? decodeURIComponent(entry.slice(prefix.length)) : null;
}

export function getApiErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (error instanceof ApiClientError) {
    return error.message;
  }
  return fallback;
}

export class ApiClient {
  private accessToken: string | null = null;

  setAccessToken(accessToken: string | null): void {
    this.accessToken = accessToken;
  }

  getAccessToken(): string | null {
    return this.accessToken;
  }

  async request<T>(
    path: string,
    init: RequestInit = {},
    options: RequestOptions = {},
  ): Promise<T> {
    const headers = new Headers(init.headers);
    const hasBody = init.body !== undefined && init.body !== null;

    const isFormData =
      typeof FormData !== "undefined" && init.body instanceof FormData;
    if (hasBody && !headers.has("Content-Type") && !isFormData) {
      headers.set("Content-Type", "application/json");
    }

    if (options.authenticated) {
      if (!this.accessToken) {
        throw new ApiClientError(
          401,
          "AUTHENTICATION_REQUIRED",
          "Please sign in to continue.",
        );
      }
      headers.set("Authorization", `Bearer ${this.accessToken}`);
    }

    if (options.csrf) {
      const csrfToken = readCsrfToken();
      if (csrfToken) {
        headers.set("X-CSRF-Token", csrfToken);
      }
    }

    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}${path}`, {
        ...init,
        headers,
        credentials: options.withCredentials ? "include" : "same-origin",
      });
    } catch {
      throw new ApiClientError(
        0,
        "NETWORK_ERROR",
        "Unable to reach the server. Please try again.",
      );
    }

    if (!response.ok) {
      await this.throwResponseError(response);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    if (options.responseType === "blob") {
      return (await response.blob()) as T;
    }

    const body = await response.text();
    if (!body) {
      return undefined as T;
    }

    try {
      return JSON.parse(body) as T;
    } catch {
      throw new ApiClientError(
        response.status,
        "INVALID_RESPONSE",
        "The server returned an unexpected response.",
      );
    }
  }

  private async throwResponseError(response: Response): Promise<never> {
    let code = "REQUEST_FAILED";
    let message = "The request could not be completed. Please try again.";
    let details: ApiErrorDetail[] = [];

    try {
      const body = (await response.json()) as {
        error?: { code?: string; message?: string; details?: ApiErrorDetail[] };
      };
      if (body.error) {
        code = body.error.code ?? code;
        message = body.error.message ?? message;
        details = body.error.details ?? [];
      }
    } catch {
      // Use the generic message for non-JSON or malformed error responses.
    }

    if (response.status === 401 && code === "REQUEST_FAILED") {
      code = "AUTHENTICATION_REQUIRED";
      message = "Your session has expired. Please sign in again.";
    }

    throw new ApiClientError(response.status, code, message, details);
  }
}

export const apiClient = new ApiClient();
