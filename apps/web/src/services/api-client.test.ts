import { afterEach, describe, expect, it, vi } from "vitest";

import {
  ApiClientError,
  apiClient,
  getApiErrorMessage,
} from "@/services/api-client";
import { errorBody, installFetchMock, mockFetchResponse } from "@/test/fetch";

describe("apiClient", () => {
  afterEach(() => {
    apiClient.setAccessToken(null);
    document.cookie = "knowbase_csrf=; Max-Age=0; path=/";
    vi.unstubAllGlobals();
  });

  it("sends in-memory bearer tokens and CSRF headers with credentialed requests", async () => {
    document.cookie = "knowbase_csrf=csrf-token-123; path=/";
    const fetchMock = installFetchMock(() =>
      mockFetchResponse({ message: "OK" }),
    );
    apiClient.setAccessToken("access-token-123");

    await apiClient.request(
      "/auth/logout",
      { method: "POST" },
      { authenticated: true, withCredentials: true, csrf: true },
    );

    const [, init] = fetchMock.mock.calls[0] ?? [];
    const headers = new Headers(init?.headers);
    expect(headers.get("Authorization")).toBe("Bearer access-token-123");
    expect(headers.get("X-CSRF-Token")).toBe("csrf-token-123");
    expect(init?.credentials).toBe("include");
  });

  it("normalizes API error responses", async () => {
    installFetchMock(() =>
      errorBody("EMAIL_ALREADY_EXISTS", "That email is already registered", 409),
    );

    await expect(
      apiClient.request("/auth/register", {
        method: "POST",
        body: JSON.stringify({ email: "taken@example.com" }),
      }),
    ).rejects.toBeInstanceOf(ApiClientError);

    try {
      await apiClient.request("/auth/register", {
        method: "POST",
        body: JSON.stringify({ email: "taken@example.com" }),
      });
    } catch (error) {
      expect(getApiErrorMessage(error)).toBe("That email is already registered");
    }
  });
});
