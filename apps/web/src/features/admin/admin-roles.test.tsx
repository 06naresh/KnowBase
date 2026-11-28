import { act, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AdminRolesPage } from "@/pages/admin/AdminRolesPage";
import { adminUser, installAuthenticatedFetchMock, mockFetchResponse } from "@/test/fetch";
import { renderWithAuth } from "@/test/render";

describe("admin roles overview", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows only approved roles and directs role changes to user management", async () => {
    installAuthenticatedFetchMock(() => mockFetchResponse({ data: [] }), adminUser);

    await act(async () => {
      renderWithAuth(<AdminRolesPage />, "/admin/roles");
    });

    const approvedRoles = screen.getByRole("list");
    expect(within(approvedRoles).getByText("CUSTOMER")).toBeInTheDocument();
    expect(within(approvedRoles).getByText("AGENT")).toBeInTheDocument();
    expect(within(approvedRoles).getByText("ADMIN")).toBeInTheDocument();
    expect(approvedRoles.textContent?.match(/CUSTOMER|AGENT|ADMIN/g)).toHaveLength(3);

    expect(
      screen.getByText(/Role assignments are changed in User Management/),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Go to User Management/ })).toHaveAttribute(
      "href",
      "/admin/users",
    );
  });
});
