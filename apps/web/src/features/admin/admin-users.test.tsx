import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useLocation } from "react-router-dom";

import { AdminUsersPage } from "@/pages/admin/AdminUsersPage";
import { apiClient } from "@/services/api-client";
import {
  adminUser,
  errorBody,
  installAuthenticatedFetchMock,
  mockFetchResponse,
} from "@/test/fetch";
import { renderWithAuth } from "@/test/render";
import type { UserDetailData, UserRole } from "@/types/api";

const userId = "44444444-4444-4444-8444-444444444444";
const password = "StrongPass123!";

function makeUser(overrides: Partial<UserDetailData> = {}): UserDetailData {
  return {
    ...adminUser,
    id: userId,
    is_active: true,
    created_at: "2026-11-01T10:00:00Z",
    is_verified: true,
    updated_at: "2026-11-20T10:00:00Z",
    last_login_at: "2026-11-21T10:00:00Z",
    deleted_at: null,
    phone: null,
    avatar_url: null,
    timezone: null,
    ...overrides,
  };
}

function listResponse(users: UserDetailData[], totalPages = 1) {
  return {
    data: users,
    pagination: {
      page: 1,
      page_size: 10,
      total_items: totalPages * users.length,
      total_pages: totalPages,
    },
  };
}

function LocationProbe() {
  const location = useLocation();
  return (
    <output data-testid="admin-location">
      {location.pathname}
      {location.search}
    </output>
  );
}

async function renderUsersPage() {
  await act(async () => {
    renderWithAuth(
      <>
        <LocationProbe />
        <AdminUsersPage />
      </>,
      "/admin/users",
    );
  });
}

async function openDetails(interact: ReturnType<typeof userEvent.setup>) {
  await interact.click(
    await screen.findByRole("button", { name: /View details for Ada Administrator/ }),
  );
  expect(
    await screen.findByRole("heading", { name: "Account details" }),
  ).toBeInTheDocument();
}

describe("admin user management", () => {
  afterEach(() => {
    apiClient.setAccessToken(null);
    vi.unstubAllGlobals();
  });

  it("keeps search, role, status, and page filters in the URL", async () => {
    const interact = userEvent.setup();
    const listUrls: string[] = [];

    installAuthenticatedFetchMock(
      (url) => {
        if (url.includes("/api/v1/users?")) {
          listUrls.push(url);
          return mockFetchResponse(listResponse([makeUser()], 3));
        }
        return mockFetchResponse({ data: [] });
      },
      adminUser,
    );

    await renderUsersPage();

    await interact.type(await screen.findByLabelText("Search users"), "ada");
    await interact.selectOptions(screen.getByLabelText("Role filter"), "ADMIN");
    await interact.selectOptions(screen.getByLabelText("Status filter"), "true");
    await interact.click(screen.getByRole("button", { name: "Search" }));

    await waitFor(() => {
      expect(
        listUrls.some(
          (url) =>
            url.includes("search=ada") &&
            url.includes("role=ADMIN") &&
            url.includes("is_active=true"),
        ),
      ).toBe(true);
    });
    expect(screen.getByTestId("admin-location")).toHaveTextContent("search=ada");
    expect(screen.getByTestId("admin-location")).toHaveTextContent("role=ADMIN");

    const nextButton = screen.getByRole("button", { name: /Next/ });
    await interact.click(nextButton);

    await waitFor(() => {
      expect(listUrls.some((url) => url.includes("page=2"))).toBe(true);
    });
    expect(screen.getByTestId("admin-location")).toHaveTextContent("page=2");
    expect(screen.getByText("Page 2 of 3")).toBeInTheDocument();
  });

  it("uses one form to create all three approved roles and refreshes after success", async () => {
    const interact = userEvent.setup();
    const createdRoles: UserRole[] = [];
    let listFetchCount = 0;

    installAuthenticatedFetchMock(
      (url, init) => {
        if (url.includes("/api/v1/users?")) {
          listFetchCount += 1;
          return mockFetchResponse({ data: [], pagination: listResponse([]).pagination });
        }
        if (
          url.includes("/api/v1/admin/users") &&
          init.method === "POST"
        ) {
          const body = JSON.parse(String(init.body)) as Record<string, string>;
          createdRoles.push(body.role as UserRole);
          return mockFetchResponse(
            {
              data: {
                id: `created-${createdRoles.length}`,
                first_name: body.first_name,
                last_name: body.last_name ?? null,
                email: body.email,
                role: body.role,
                is_active: true,
                created_at: "2026-11-29T10:00:00Z",
              },
              message: "User created successfully",
            },
            201,
          );
        }
        return mockFetchResponse({ data: [] });
      },
      adminUser,
    );

    await renderUsersPage();
    const initialListFetches = listFetchCount;

    const createAccount = async (role: UserRole, email: string) => {
      await interact.type(screen.getByLabelText("First name"), "New");
      await interact.type(screen.getByLabelText("Email"), email);
      await interact.type(screen.getByLabelText("Password"), password);
      await interact.selectOptions(screen.getByLabelText("Role"), role);
      await interact.click(screen.getByRole("button", { name: "Create account" }));
      expect(
        await screen.findByText(`${role} account created for ${email}.`),
      ).toBeInTheDocument();
    };

    await createAccount("CUSTOMER", "new.customer@example.com");
    await createAccount("AGENT", "new.agent@example.com");
    await createAccount("ADMIN", "new.admin@example.com");

    expect(createdRoles).toEqual(["CUSTOMER", "AGENT", "ADMIN"]);
    expect(listFetchCount).toBeGreaterThan(initialListFetches);
    expect(screen.queryByText(password)).not.toBeInTheDocument();
    expect(screen.queryByDisplayValue(password)).not.toBeInTheDocument();
  }, 20_000);

  it("shows current and proposed roles before confirming a role change", async () => {
    const interact = userEvent.setup();
    let detail = makeUser({ role: "CUSTOMER" });
    const patchBodies: Array<Record<string, unknown>> = [];

    installAuthenticatedFetchMock(
      (url, init) => {
        if (url.includes(`/api/v1/users/${userId}/role`) && init.method === "PATCH") {
          patchBodies.push(JSON.parse(String(init.body)) as Record<string, unknown>);
          detail = { ...detail, role: "AGENT" };
          return mockFetchResponse({
            data: { id: userId, role: "AGENT", updated_at: "2026-11-29T10:00:00Z" },
            message: "Role updated successfully",
          });
        }
        if (url.includes(`/api/v1/users/${userId}`)) {
          return mockFetchResponse({ data: detail, message: "User retrieved" });
        }
        if (url.includes("/api/v1/users?")) {
          return mockFetchResponse(listResponse([detail]));
        }
        return mockFetchResponse({ data: [] });
      },
      adminUser,
    );

    await renderUsersPage();
    await openDetails(interact);

    await interact.selectOptions(screen.getByLabelText("New role"), "AGENT");
    await interact.click(screen.getByRole("button", { name: "Review role change" }));

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("Change role from CUSTOMER to AGENT");
    expect(dialog).toHaveTextContent(
      "Changing a role changes this user's permissions",
    );

    await interact.click(screen.getByRole("button", { name: "Confirm role change" }));

    await waitFor(() => {
      expect(patchBodies).toEqual([{ role: "AGENT" }]);
    });
    expect(
      await screen.findByText("Role updated successfully."),
    ).toBeInTheDocument();
  });

  it("displays a last-active-administrator rejection without changing the shown role", async () => {
    const interact = userEvent.setup();
    const detail = makeUser({ role: "ADMIN" });

    installAuthenticatedFetchMock(
      (url, init) => {
        if (url.includes(`/api/v1/users/${userId}/role`) && init.method === "PATCH") {
          return errorBody(
            "LAST_ACTIVE_ADMIN",
            "Cannot demote the last active administrator.",
            409,
          );
        }
        if (url.includes(`/api/v1/users/${userId}`)) {
          return mockFetchResponse({ data: detail, message: "User retrieved" });
        }
        if (url.includes("/api/v1/users?")) {
          return mockFetchResponse(listResponse([detail]));
        }
        return mockFetchResponse({ data: [] });
      },
      adminUser,
    );

    await renderUsersPage();
    await openDetails(interact);

    await interact.selectOptions(screen.getByLabelText("New role"), "CUSTOMER");
    await interact.click(screen.getByRole("button", { name: "Review role change" }));
    await interact.click(screen.getByRole("button", { name: "Confirm role change" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Cannot demote the last active administrator.",
    );
    expect(
      screen.getByText("Role", { selector: "dt" }).parentElement,
    ).toHaveTextContent("ADMIN");
    expect(screen.queryByText("Role updated successfully.")).not.toBeInTheDocument();
  });

  it("requires confirmation before deactivation and keeps the active state after a backend rejection", async () => {
    const interact = userEvent.setup();
    const detail = makeUser({ role: "ADMIN" });

    installAuthenticatedFetchMock(
      (url, init) => {
        if (url.includes(`/api/v1/users/${userId}/status`) && init.method === "PATCH") {
          return errorBody(
            "LAST_ACTIVE_ADMIN",
            "Cannot deactivate the last active administrator.",
            409,
          );
        }
        if (url.includes(`/api/v1/users/${userId}`)) {
          return mockFetchResponse({ data: detail, message: "User retrieved" });
        }
        if (url.includes("/api/v1/users?")) {
          return mockFetchResponse(listResponse([detail]));
        }
        return mockFetchResponse({ data: [] });
      },
      adminUser,
    );

    await renderUsersPage();
    await openDetails(interact);

    await interact.click(screen.getByRole("button", { name: "Deactivate account" }));
    expect(screen.getByRole("dialog")).toHaveTextContent(
      "will no longer be able to authenticate or access protected features",
    );
    await interact.click(screen.getByRole("button", { name: "Confirm deactivation" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Cannot deactivate the last active administrator.",
    );
    expect(screen.getByText("Account status").parentElement).toHaveTextContent("Active");
    expect(screen.queryByText("Account deactivated.")).not.toBeInTheDocument();
  });

  it("confirms a soft-delete, sends the approved request, and refreshes the account", async () => {
    const interact = userEvent.setup();
    let detail = makeUser({ role: "CUSTOMER" });
    let deleteCalled = false;

    installAuthenticatedFetchMock(
      (url, init) => {
        if (url.includes(`/api/v1/admin/users/${userId}`) && init.method === "DELETE") {
          deleteCalled = true;
          detail = {
            ...detail,
            is_active: false,
            deleted_at: "2026-11-29T10:00:00Z",
            updated_at: "2026-11-29T10:00:00Z",
          };
          return mockFetchResponse({
            data: {
              id: userId,
              is_active: false,
              deleted_at: detail.deleted_at,
              updated_at: detail.updated_at,
            },
            message: "User soft-deleted",
          });
        }
        if (url.includes(`/api/v1/users/${userId}`)) {
          return mockFetchResponse({ data: detail, message: "User retrieved" });
        }
        if (url.includes("/api/v1/users?")) {
          return mockFetchResponse(listResponse([detail]));
        }
        return mockFetchResponse({ data: [] });
      },
      adminUser,
    );

    await renderUsersPage();
    await openDetails(interact);

    await interact.click(screen.getByRole("button", { name: "Soft-delete account" }));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("soft deletion, not permanent erasure");
    expect(dialog).toHaveTextContent("retained history remains available");
    await interact.click(screen.getByRole("button", { name: "Confirm soft-delete" }));

    await waitFor(() => {
      expect(deleteCalled).toBe(true);
    });
    expect(await screen.findByText("Account soft-deleted.")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText("Account status").parentElement).toHaveTextContent(
        "Deleted",
      );
    });
    expect(screen.getByRole("button", { name: "Restore account" })).toBeInTheDocument();
  });

  it("shows a create failure without refreshing the user list", async () => {
    const interact = userEvent.setup();
    let listFetchCount = 0;

    installAuthenticatedFetchMock(
      (url, init) => {
        if (
          url.includes("/api/v1/admin/users") &&
          init.method === "POST"
        ) {
          return errorBody(
            "EMAIL_ALREADY_EXISTS",
            "An account with this email already exists.",
            409,
          );
        }
        if (url.includes("/api/v1/users?")) {
          listFetchCount += 1;
          return mockFetchResponse(listResponse([makeUser()]));
        }
        return mockFetchResponse({ data: [] });
      },
      adminUser,
    );

    await renderUsersPage();
    await waitFor(() => {
      expect(listFetchCount).toBeGreaterThan(0);
    });
    const initialListFetches = listFetchCount;

    await interact.type(screen.getByLabelText("First name"), "Duplicate");
    await interact.type(screen.getByLabelText("Email"), "existing@example.com");
    await interact.type(screen.getByLabelText("Password"), password);
    await interact.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "An account with this email already exists.",
    );
    expect(listFetchCount).toBe(initialListFetches);
    expect(screen.queryByText(/account created for/)).not.toBeInTheDocument();
  }, 10_000);
});
