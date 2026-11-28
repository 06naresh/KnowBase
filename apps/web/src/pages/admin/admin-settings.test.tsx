import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AdminSettingsPage } from "@/pages/admin/AdminSettingsPage";
import { adminUser, installAuthenticatedFetchMock } from "@/test/fetch";
import { renderWithAuth } from "@/test/render";

describe("admin settings", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("explains configuration boundaries without controls or secrets", async () => {
    installAuthenticatedFetchMock(() => {
      throw new Error("Settings must not call an API");
    }, adminUser);

    renderWithAuth(<AdminSettingsPage />, "/admin/settings");

    expect(
      await screen.findByRole("heading", { name: "Settings" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Environment-managed configuration" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/No editable settings are exposed here/i),
    ).toBeInTheDocument();

    expect(screen.queryAllByRole("textbox")).toHaveLength(0);
    expect(screen.queryAllByRole("combobox")).toHaveLength(0);
    expect(screen.queryAllByRole("checkbox")).toHaveLength(0);
    expect(screen.queryAllByRole("button")).toHaveLength(0);

    const text = document.body.textContent ?? "";
    expect(text).not.toContain("DATABASE_URL");
    expect(text).not.toContain("JWT_SECRET");
    expect(text.toLowerCase()).not.toContain("password");
  });
});
