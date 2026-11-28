import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Providers } from "@/app/providers";
import App from "@/App";
import {
  adminUser,
  agentUser,
  customerUser,
  errorBody,
  installAuthenticatedFetchMock,
  installFetchMock,
  mockFetchResponse,
} from "@/test/fetch";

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

  it("redirects unauthenticated visitors away from the customer portal", async () => {
    window.history.pushState({}, "", "/customer/dashboard");

    await act(async () => {
      render(
        <Providers>
          <App />
        </Providers>,
      );
    });

    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/login");
    expect(window.location.search).toContain("next=%2Fcustomer%2Fdashboard");
  });

  it("renders the customer dashboard for an authenticated customer", async () => {
    window.history.pushState({}, "", "/customer/dashboard");
    installAuthenticatedFetchMock((url) => {
      if (url.includes("/knowledge/articles")) {
        return mockFetchResponse({
          data: [],
          pagination: { page: 1, page_size: 3, total_items: 0, total_pages: 0 },
        });
      }
      if (url.includes("/tickets")) {
        return mockFetchResponse({
          data: [],
          pagination: { page: 1, page_size: 5, total_items: 0, total_pages: 0 },
        });
      }
      return mockFetchResponse({ data: [] });
    });

    await act(async () => {
      render(
        <Providers>
          <App />
        </Providers>,
      );
    });

    expect(
      await screen.findByRole("heading", { name: /Welcome back, Ada/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Customer navigation" }),
    ).toBeInTheDocument();
  });

  it("redirects non-customer users away from the customer portal", async () => {
    window.history.pushState({}, "", "/customer/dashboard");
    installAuthenticatedFetchMock(
      (url) => {
        if (url.includes("/knowledge/articles")) {
          return mockFetchResponse({
            data: [],
            pagination: { page: 1, page_size: 3, total_items: 0, total_pages: 0 },
          });
        }
        return mockFetchResponse({ data: [] });
      },
      { ...customerUser, role: "AGENT" },
    );

    await act(async () => {
      render(
        <Providers>
          <App />
        </Providers>,
      );
    });

    expect(
      await screen.findByRole("heading", {
        name: /Find answers and get back to what matters/i,
      }),
    ).toBeInTheDocument();
  });

  it("renders the agent dashboard for an authenticated agent", async () => {
    window.history.pushState({}, "", "/agent/dashboard");
    installAuthenticatedFetchMock(
      (url) => {
        if (url.includes("/tickets")) {
          return mockFetchResponse({
            data: [],
            pagination: { page: 1, page_size: 100, total_items: 0, total_pages: 0 },
          });
        }
        return mockFetchResponse({ data: [] });
      },
      agentUser,
    );

    await act(async () => {
      render(
        <Providers>
          <App />
        </Providers>,
      );
    });

    expect(
      await screen.findByRole("heading", { name: "Agent dashboard" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Agent navigation" }),
    ).toBeInTheDocument();
  });

  it("redirects non-agent users away from the agent portal", async () => {
    window.history.pushState({}, "", "/agent/tickets");
    installAuthenticatedFetchMock(() => mockFetchResponse({ data: [] }));

    await act(async () => {
      render(
        <Providers>
          <App />
        </Providers>,
      );
    });

    expect(
      await screen.findByRole("heading", {
        name: /Find answers and get back to what matters/i,
      }),
    ).toBeInTheDocument();
    expect(window.location.pathname).toBe("/");
  });

  it("redirects unauthenticated visitors away from the admin portal", async () => {
    window.history.pushState({}, "", "/admin/users");

    await act(async () => {
      render(
        <Providers>
          <App />
        </Providers>,
      );
    });

    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/login");
    expect(window.location.search).toContain("next=%2Fadmin%2Fusers");
  });

  it("redirects non-admin users away from the admin portal", async () => {
    window.history.pushState({}, "", "/admin/users");
    installAuthenticatedFetchMock(
      () => mockFetchResponse({ data: [] }),
      { ...adminUser, role: "AGENT" },
    );

    await act(async () => {
      render(
        <Providers>
          <App />
        </Providers>,
      );
    });

    expect(
      await screen.findByRole("heading", {
        name: /Find answers and get back to what matters/i,
      }),
    ).toBeInTheDocument();
    expect(window.location.pathname).toBe("/");
  });
});
