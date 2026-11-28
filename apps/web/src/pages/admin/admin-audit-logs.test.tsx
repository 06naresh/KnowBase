import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AdminAuditLogsPage } from "@/pages/admin/AdminAuditLogsPage";
import {
  adminUser,
  installAuthenticatedFetchMock,
  mockFetchResponse,
} from "@/test/fetch";
import { renderWithAuth } from "@/test/render";

const logId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

function log() {
  return {
    id: logId,
    actor_id: adminUser.id,
    actor_email: adminUser.email,
    action: "USER_ROLE_CHANGED",
    entity_type: "user",
    entity_id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    details: {
      old_role: "AGENT",
      new_role: "ADMIN",
      password: "hunter2",
      access_token: "secret-token",
    },
    ip_address: "127.0.0.1",
    created_at: "2026-11-29T10:00:00Z",
  };
}

describe("admin audit logs", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders read-only records, safe details, and applied filters", async () => {
    const user = userEvent.setup();
    const fetchMock = installAuthenticatedFetchMock(
      (url) => {
        if (url.includes(`/audit-logs/${logId}`)) {
          return mockFetchResponse({ data: log(), message: "Log loaded" });
        }
        if (url.includes("/audit-logs?")) {
          return mockFetchResponse({
            data: [log()],
            pagination: { page: 1, page_size: 10, total_items: 1, total_pages: 1 },
          });
        }
        return mockFetchResponse({ data: [] });
      },
      adminUser,
    );

    renderWithAuth(<AdminAuditLogsPage />, "/admin/audit-logs");

    expect(
      await screen.findByRole("heading", { name: "Audit logs" }),
    ).toBeInTheDocument();
    expect(await screen.findByText("USER_ROLE_CHANGED")).toBeInTheDocument();
    expect(screen.getByText(adminUser.email)).toBeInTheDocument();

    expect(
      screen.queryAllByRole("button", {
        name: /edit|delete|deactivate|publish|unpublish|create|save/i,
      }),
    ).toHaveLength(0);

    const row = screen.getByText("USER_ROLE_CHANGED").closest("tr");
    await user.click(
      within(row as HTMLElement).getByRole("button", { name: "View details" }),
    );

    expect(await screen.findByText("Audit log details")).toBeInTheDocument();
    const safeDetails = screen.getByText("Safe details").parentElement;
    expect(within(safeDetails as HTMLElement).getByText(/old role/)).toBeInTheDocument();
    expect(within(safeDetails as HTMLElement).getByText("AGENT")).toBeInTheDocument();
    expect(within(safeDetails as HTMLElement).getByText(/new role/)).toBeInTheDocument();
    expect(within(safeDetails as HTMLElement).getByText("ADMIN")).toBeInTheDocument();
    expect(document.body.textContent).not.toContain("hunter2");
    expect(document.body.textContent).not.toContain("secret-token");

    await user.type(screen.getByLabelText("Actor ID"), adminUser.id);
    await user.type(screen.getByLabelText("Action"), "USER_ROLE_CHANGED");
    await user.type(screen.getByLabelText("Entity type"), "user");
    await user.type(screen.getByLabelText("From"), "2026-11-01");
    await user.type(screen.getByLabelText("To"), "2026-11-30");
    await user.click(screen.getByRole("button", { name: "Search logs" }));

    await waitFor(() => {
      const calls = fetchMock.mock.calls.filter(([url]) =>
        String(url).includes("/audit-logs?"),
      );
      expect(calls.length).toBeGreaterThan(0);
      const latest = new URL(String(calls[calls.length - 1][0]));
      expect(latest.searchParams.get("actor_id")).toBe(adminUser.id);
      expect(latest.searchParams.get("action")).toBe("USER_ROLE_CHANGED");
      expect(latest.searchParams.get("entity_type")).toBe("user");
      expect(latest.searchParams.get("created_from")).toBe("2026-11-01T00:00:00Z");
      expect(latest.searchParams.get("created_to")).toBe("2026-11-30T23:59:59Z");
    });
  }, 15_000);
});
