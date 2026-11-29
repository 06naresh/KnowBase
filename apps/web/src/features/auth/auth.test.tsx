import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useQuery } from "@tanstack/react-query";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router-dom";

import { ForgotPasswordPage } from "@/pages/ForgotPasswordPage";
import { LoginPage } from "@/pages/LoginPage";
import { RegisterPage } from "@/pages/RegisterPage";
import { ResetPasswordPage } from "@/pages/ResetPasswordPage";
import { apiClient } from "@/services/api-client";
import { errorBody, installFetchMock, mockFetchResponse } from "@/test/fetch";
import { renderWithAuth, renderWithRouter } from "@/test/render";

const accessToken = "phase8-access-token";

function currentUser() {
  return {
    id: "user-1",
    first_name: "Alex",
    last_name: "Morgan",
    email: "alex@example.com",
    role: "CUSTOMER",
  };
}

function loginSuccess() {
  return mockFetchResponse({
    data: {
      access_token: accessToken,
      token_type: "bearer",
      expires_in: 900,
      user: currentUser(),
    },
  });
}

describe("authentication forms and session handling", () => {
  beforeEach(() => {
    window.localStorage.clear();
    apiClient.setAccessToken(null);
    installFetchMock((url) => {
      if (url.includes("/auth/refresh")) {
        return errorBody("AUTHENTICATION_REQUIRED", "No active session", 401);
      }
      if (url.includes("/auth/login")) {
        return loginSuccess();
      }
      if (url.includes("/auth/me")) {
        return mockFetchResponse({ data: currentUser(), message: "Current user" });
      }
      return mockFetchResponse({ message: "OK" });
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    apiClient.setAccessToken(null);
  });

  it("keeps public queries intact when anonymous session restore fails", async () => {
    installFetchMock((url) => {
      if (url.includes("/auth/refresh")) {
        return errorBody("AUTHENTICATION_REQUIRED", "No active session", 401);
      }
      return mockFetchResponse({ data: "Public content loaded" });
    });

    function PublicContent() {
      const query = useQuery({
        queryKey: ["public-content", "anonymous-restore"],
        queryFn: () =>
          apiClient.request<{ data: string }>("/public-content").then(
            (response) => response.data,
          ),
      });

      return <div>{query.isPending ? "Loading public content" : query.data}</div>;
    }

    renderWithAuth(<PublicContent />);

    expect(await screen.findByText("Public content loaded")).toBeInTheDocument();
  });

  it("shows field validation before submitting login", async () => {
    const user = userEvent.setup();
    renderWithAuth(<LoginPage />);

    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Email is required")).toBeInTheDocument();
    expect(screen.getByText("Password is required")).toBeInTheDocument();
  });

  it("toggles password visibility on the login form", async () => {
    const user = userEvent.setup();
    renderWithAuth(<LoginPage />);
    const password = screen.getByLabelText("Password");

    expect(password).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(password).toHaveAttribute("type", "text");
    await user.click(screen.getByRole("button", { name: "Hide password" }));
    expect(password).toHaveAttribute("type", "password");
  });

  it("keeps the access token in memory and sends no role from the login form", async () => {
    const user = userEvent.setup();
    const fetchMock = installFetchMock((url) => {
      if (url.includes("/auth/refresh")) {
        return errorBody("AUTHENTICATION_REQUIRED", "No active session", 401);
      }
      if (url.includes("/auth/login")) {
        return loginSuccess();
      }
      if (url.includes("/auth/me")) {
        return mockFetchResponse({ data: currentUser(), message: "Current user" });
      }
      return mockFetchResponse({ message: "OK" });
    });

    renderWithAuth(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/customer/dashboard"
          element={<div>Signed-in customer home</div>}
        />
      </Routes>,
    );

    await user.type(screen.getByLabelText("Email address"), "alex@example.com");
    await user.type(screen.getByLabelText("Password"), "ExamplePassword123!");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(
      await screen.findByText("Signed-in customer home"),
    ).toBeInTheDocument();

    const loginCall = fetchMock.mock.calls.find(([url]) =>
      String(url).includes("/auth/login"),
    );
    expect(loginCall).toBeDefined();
    const loginBody = JSON.parse(String(loginCall?.[1]?.body));
    expect(loginBody).toEqual({
      email: "alex@example.com",
      password: "ExamplePassword123!",
    });

    const storedValues = Array.from(
      { length: window.localStorage.length },
      (_, index) => window.localStorage.getItem(window.localStorage.key(index) ?? ""),
    );
    expect(storedValues.some((value) => value?.includes(accessToken))).toBe(false);

    await apiClient.request("/auth/me", {}, { authenticated: true });
    const meCall = [...fetchMock.mock.calls]
      .reverse()
      .find(([url]) => String(url).includes("/auth/me"));
    const headers = new Headers(meCall?.[1]?.headers);
    expect(headers.get("Authorization")).toBe(`Bearer ${accessToken}`);
  });

  it("sends agents to the agent dashboard after sign-in", async () => {
    const user = userEvent.setup();
    const agent = { ...currentUser(), role: "AGENT" as const };
    installFetchMock((url) => {
      if (url.includes("/auth/refresh")) {
        return errorBody("AUTHENTICATION_REQUIRED", "No active session", 401);
      }
      if (url.includes("/auth/login")) {
        return mockFetchResponse({
          data: {
            access_token: accessToken,
            token_type: "bearer",
            expires_in: 900,
            user: agent,
          },
        });
      }
      return mockFetchResponse({ message: "OK" });
    });

    renderWithAuth(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/agent/dashboard" element={<div>Agent workspace home</div>} />
      </Routes>,
    );

    await user.type(screen.getByLabelText("Email address"), "alex@example.com");
    await user.type(screen.getByLabelText("Password"), "ExamplePassword123!");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Agent workspace home")).toBeInTheDocument();
  });

  it("sends administrators to the admin dashboard after sign-in", async () => {
    const user = userEvent.setup();
    const admin = { ...currentUser(), role: "ADMIN" as const };
    installFetchMock((url) => {
      if (url.includes("/auth/refresh")) {
        return errorBody("AUTHENTICATION_REQUIRED", "No active session", 401);
      }
      if (url.includes("/auth/login")) {
        return mockFetchResponse({
          data: {
            access_token: accessToken,
            token_type: "bearer",
            expires_in: 900,
            user: admin,
          },
        });
      }
      return mockFetchResponse({ message: "OK" });
    });

    renderWithAuth(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin/dashboard" element={<div>Administration home</div>} />
      </Routes>,
    );

    await user.type(screen.getByLabelText("Email address"), "alex@example.com");
    await user.type(screen.getByLabelText("Password"), "ExamplePassword123!");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Administration home")).toBeInTheDocument();
  });

  it("rejects mismatched registration passwords", async () => {
    const user = userEvent.setup();
    renderWithAuth(<RegisterPage />, "/register");

    await user.type(screen.getByLabelText("First name"), "Alex");
    await user.type(screen.getByLabelText("Email address"), "alex@example.com");
    await user.type(screen.getByLabelText("Password"), "ExamplePassword123!");
    await user.type(
      screen.getByLabelText("Confirm password"),
      "DifferentPassword123!",
    );
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByText("Passwords do not match")).toBeInTheDocument();
  });

  it("registers a customer without offering a privileged role", async () => {
    const user = userEvent.setup();
    let registrationBody: Record<string, unknown> | null = null;
    installFetchMock((url, init) => {
      if (url.includes("/auth/register")) {
        registrationBody = JSON.parse(String(init.body)) as Record<string, unknown>;
        return mockFetchResponse(
          {
            data: {
              id: "user-2",
              first_name: "Alex",
              last_name: "Morgan",
              email: "alex@example.com",
              role: "CUSTOMER",
            },
            message: "Account created successfully",
          },
          201,
        );
      }
      return mockFetchResponse({ message: "OK" });
    });
    renderWithAuth(<RegisterPage />, "/register");

    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    await user.type(screen.getByLabelText("First name"), "Alex");
    await user.type(screen.getByLabelText("Last name"), "Morgan");
    await user.type(screen.getByLabelText("Email address"), "alex@example.com");
    await user.type(screen.getByLabelText("Password"), "ExamplePassword123!");
    await user.type(
      screen.getByLabelText("Confirm password"),
      "ExamplePassword123!",
    );
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(
      await screen.findByRole("heading", { name: "Account created" }),
    ).toBeInTheDocument();
    expect(registrationBody).toEqual({
      first_name: "Alex",
      last_name: "Morgan",
      email: "alex@example.com",
      password: "ExamplePassword123!",
    });
    expect(registrationBody).not.toHaveProperty("role");
  });

  it("confirms a forgot-password request without revealing account existence", async () => {
    const user = userEvent.setup();
    renderWithRouter(<ForgotPasswordPage />, "/forgot-password");

    await user.type(screen.getByLabelText("Email address"), "alex@example.com");
    await user.click(screen.getByRole("button", { name: "Send reset link" }));

    expect(
      await screen.findByRole("heading", { name: "Check your email" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/If the account is eligible, a password reset link has been sent/i),
    ).toBeInTheDocument();
  });

  it("rejects a reset link without a token", () => {
    renderWithRouter(<ResetPasswordPage />, "/reset-password");

    expect(
      screen.getByText(/This reset link is missing its token/i),
    ).toBeInTheDocument();
  });
});
