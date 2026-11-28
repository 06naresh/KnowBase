import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AdminCategoriesPage } from "@/pages/admin/AdminCategoriesPage";
import {
  adminUser,
  installAuthenticatedFetchMock,
  mockFetchResponse,
} from "@/test/fetch";
import { renderWithAuth } from "@/test/render";

const categoryId = "11111111-1111-4111-8111-111111111111";

describe("admin ticket categories", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("requires confirmation before deactivating a category", async () => {
    const user = userEvent.setup();
    const fetchMock = installAuthenticatedFetchMock(
      (url, init) => {
        if (url.includes(`/categories/${categoryId}`) && init?.method === "DELETE") {
          return mockFetchResponse({
            data: {
              id: categoryId,
              name: "Technical Support",
              slug: "technical-support",
              description: null,
              is_active: false,
              created_at: "2026-01-01T00:00:00Z",
              updated_at: "2026-11-29T00:00:00Z",
            },
            message: "Category deactivated",
          });
        }
        if (url.includes("/categories")) {
          return mockFetchResponse({
            data: [{ id: categoryId, name: "Technical Support" }],
            message: "Categories loaded",
          });
        }
        return mockFetchResponse({ data: [] });
      },
      adminUser,
    );

    renderWithAuth(<AdminCategoriesPage />, "/admin/categories");

    expect(
      await screen.findByRole("heading", { name: "Ticket categories" }),
    ).toBeInTheDocument();

    const list = await screen.findByRole("region", {
      name: "Ticket category list",
    });
    await waitFor(() => {
      expect(within(list).getByText("Technical Support")).toBeInTheDocument();
    });
    await user.click(
      within(list).getByRole("button", { name: "Deactivate" }),
    );

    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText(/Existing tickets remain/i),
    ).toBeInTheDocument();
    await user.click(
      within(dialog).getByRole("button", { name: "Deactivate category" }),
    );

    await waitFor(() => {
      const call = fetchMock.mock.calls.find(
        ([url, init]) =>
          String(url).includes(`/categories/${categoryId}`) &&
          init?.method === "DELETE",
      );
      expect(call).toBeDefined();
    });
  });
});
