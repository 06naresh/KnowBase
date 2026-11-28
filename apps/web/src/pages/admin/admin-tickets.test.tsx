import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AdminTicketsPage } from "@/pages/admin/AdminTicketsPage";
import {
  adminUser,
  customerUser,
  installAuthenticatedFetchMock,
  mockFetchResponse,
} from "@/test/fetch";
import { renderWithAuth } from "@/test/render";

const ticketId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const categoryId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const agentId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

function ticket(overrides: Record<string, unknown> = {}) {
  return {
    id: ticketId,
    ticket_number: 1042,
    subject: "Printer jam",
    description: "The office printer has a persistent paper jam.",
    status: "OPEN",
    priority: "MEDIUM",
    category: { id: categoryId, name: "Technical Support" },
    customer: customerUser,
    current_assignment: null,
    created_at: "2026-11-20T10:00:00Z",
    updated_at: "2026-11-21T10:00:00Z",
    resolved_at: null,
    closed_at: null,
    ...overrides,
  };
}

function listResponse() {
  return mockFetchResponse({
    data: [ticket(), ticket({ id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd", ticket_number: 1043, subject: "VPN issue" })],
    pagination: { page: 1, page_size: 10, total_items: 2, total_pages: 1 },
  });
}

function detailResponse() {
  return mockFetchResponse({
    data: {
      ...ticket(),
      messages: [
        {
          id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
          sender_id: customerUser.id,
          sender_name: "Ada Lovelace",
          message: "Public: the printer is still jammed.",
          created_at: "2026-11-21T09:00:00Z",
        },
      ],
      attachments: [],
    },
    message: "Ticket loaded",
  });
}

describe("admin ticket administration", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("applies all-ticket filters and keeps internal notes separate from public messages", async () => {
    const user = userEvent.setup();
    const fetchMock = installAuthenticatedFetchMock(
      (url) => {
        if (url.includes(`/tickets/${ticketId}/internal-notes`)) {
          return mockFetchResponse({
            data: [
              {
                id: "ffffffff-ffff-4fff-8fff-ffffffffffff",
                author_id: adminUser.id,
                author_name: "Ada Administrator",
                note: "Internal: maintenance visit scheduled.",
                created_at: "2026-11-21T11:00:00Z",
              },
            ],
            message: "Notes loaded",
          });
        }
        if (url.includes(`/tickets/${ticketId}/history`)) {
          return mockFetchResponse({
            data: { status_changes: [], assignment_changes: [], priority_changes: [] },
            message: "History loaded",
          });
        }
        if (url.includes(`/tickets/${ticketId}`)) {
          return detailResponse();
        }
        if (url.includes("/tickets?")) {
          return listResponse();
        }
        if (url.includes("/categories")) {
          return mockFetchResponse({
            data: [{ id: categoryId, name: "Technical Support" }],
            message: "Categories loaded",
          });
        }
        if (url.includes("/users")) {
          return mockFetchResponse({
            data: [
              {
                id: agentId,
                first_name: "Grace",
                last_name: "Hopper",
                email: "grace@example.com",
                role: "AGENT",
                is_active: true,
                created_at: "2026-01-01T00:00:00Z",
                is_verified: true,
                updated_at: "2026-01-01T00:00:00Z",
                last_login_at: null,
                deleted_at: null,
                phone: null,
                avatar_url: null,
                timezone: null,
              },
            ],
            pagination: { page: 1, page_size: 100, total_items: 1, total_pages: 1 },
          });
        }
        return mockFetchResponse({ data: [] });
      },
      adminUser,
    );

    renderWithAuth(<AdminTicketsPage />, "/admin/tickets");

    expect(
      await screen.findByRole("heading", { name: "Ticket administration" }),
    ).toBeInTheDocument();

    await user.selectOptions(
      await screen.findByLabelText("Status"),
      "IN_PROGRESS",
    );
    await waitFor(() => {
      const calls = fetchMock.mock.calls.filter(([url]) =>
        String(url).includes("/tickets?"),
      );
      expect(calls.length).toBeGreaterThan(0);
      const latest = new URL(String(calls[calls.length - 1][0]));
      expect(latest.searchParams.get("status")).toBe("IN_PROGRESS");
    });

    await user.selectOptions(screen.getByLabelText("Priority"), "HIGH");
    await waitFor(() => {
      const calls = fetchMock.mock.calls.filter(([url]) =>
        String(url).includes("/tickets?"),
      );
      const latest = new URL(String(calls[calls.length - 1][0]));
      expect(latest.searchParams.get("priority")).toBe("HIGH");
    });

    await user.selectOptions(screen.getByLabelText("Category"), categoryId);
    await waitFor(() => {
      const calls = fetchMock.mock.calls.filter(([url]) =>
        String(url).includes("/tickets?"),
      );
      const latest = new URL(String(calls[calls.length - 1][0]));
      expect(latest.searchParams.get("category_id")).toBe(categoryId);
    });

    await user.selectOptions(screen.getByLabelText("Assignment"), agentId);
    await waitFor(() => {
      const calls = fetchMock.mock.calls.filter(([url]) =>
        String(url).includes("/tickets?"),
      );
      const latest = new URL(String(calls[calls.length - 1][0]));
      expect(latest.searchParams.get("assigned_to")).toBe(agentId);
    });

    await user.type(screen.getByLabelText("Search all tickets"), "printer");
    await user.click(screen.getByRole("button", { name: "Search" }));
    await waitFor(() => {
      const calls = fetchMock.mock.calls.filter(([url]) =>
        String(url).includes("/tickets?"),
      );
      const latest = new URL(String(calls[calls.length - 1][0]));
      expect(latest.searchParams.get("search")).toBe("printer");
    });

    await user.click(await screen.findByRole("button", { name: "Printer jam" }));

    expect(
      await screen.findByRole("heading", { name: "Ticket workspace" }),
    ).toBeInTheDocument();

    const publicRegion = await screen.findByRole("region", {
      name: "Customer-visible public conversation",
    });
    const internalRegion = screen.getByRole("region", {
      name: "Internal notes — support team only",
    });

    expect(
      within(publicRegion).getByText("Public: the printer is still jammed."),
    ).toBeInTheDocument();
    expect(
      within(internalRegion).getByText("Internal: maintenance visit scheduled."),
    ).toBeInTheDocument();
    expect(within(publicRegion).queryByText(/Internal:/)).toBeNull();
    expect(screen.getByText(/Support-team only/)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Administrative controls" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Ticket history" })).toBeInTheDocument();
  }, 15_000);
});
