import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Providers } from "@/app/providers";
import App from "@/App";
import { errorBody, installFetchMock, mockFetchResponse } from "@/test/fetch";

describe("public application", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove("dark");
    window.history.pushState({}, "", "/");

    installFetchMock((url) => {
      if (url.includes("/auth/refresh")) {
        return errorBody("AUTHENTICATION_REQUIRED", "No active session", 401);
      }
      if (url.includes("/knowledge/articles")) {
        return mockFetchResponse({
          data: [],
          pagination: {
            page: 1,
            page_size: 3,
            total_items: 0,
            total_pages: 0,
          },
        });
      }
      if (url.includes("/categories")) {
        return mockFetchResponse({ data: [], message: "No categories" });
      }
      return mockFetchResponse({ data: [] });
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders the public home page and navigation", async () => {
    await act(async () => {
      render(
        <Providers>
          <App />
        </Providers>,
      );
    });

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /Find answers and get back to what matters/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Main navigation" }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: "Switch to dark theme" }).length,
    ).toBeGreaterThan(0);
    expect(
      await screen.findByRole("heading", { name: "Featured articles" }),
    ).toBeInTheDocument();
  });
});
