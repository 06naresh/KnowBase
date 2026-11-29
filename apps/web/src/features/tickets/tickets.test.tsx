import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Route, Routes } from "react-router-dom";

import { apiClient } from "@/services/api-client";
import {
  customerUser,
  installAuthenticatedFetchMock,
  installFetchMock,
  mockFetchResponse,
} from "@/test/fetch";
import { renderWithAuth, renderWithRouter } from "@/test/render";
import type { TicketDetailData, TicketData } from "@/types/api";

import { TicketCreatePage } from "@/pages/customer/TicketCreatePage";
import { TicketDetailPage } from "@/pages/customer/TicketDetailPage";
import { TicketListPage } from "@/pages/customer/TicketListPage";

const ticketId = "22222222-2222-4222-8222-222222222222";
const categoryId = "33333333-3333-4333-8333-333333333333";

function createTicket(overrides: Partial<TicketData> = {}): TicketData {
  return {
    id: ticketId,
    ticket_number: 1042,
    subject: "Printer is jammed",
    description: "The office printer shows a persistent paper jam error.",
    status: "OPEN",
    priority: "MEDIUM",
    category: { id: categoryId, name: "Technical Support" },
    customer: customerUser,
    created_at: "2026-11-20T10:00:00Z",
    updated_at: "2026-11-21T10:00:00Z",
    resolved_at: null,
    closed_at: null,
    ...overrides,
  };
}

function createDetail(overrides: Partial<TicketDetailData> = {}): TicketDetailData {
  return {
    ...createTicket(),
    messages: [
      {
        id: "44444444-4444-4444-8444-444444444444",
        sender_id: customerUser.id,
        sender_name: "Ada Lovelace",
        message: "I have tried clearing the tray twice.",
        created_at: "2026-11-21T10:05:00Z",
      },
    ],
    attachments: [],
    ...overrides,
  };
}

describe("customer ticket workflows", () => {
  beforeEach(() => {
    apiClient.setAccessToken("test-access-token");
    window.localStorage.clear();
  });

  afterEach(() => {
    apiClient.setAccessToken(null);
    vi.unstubAllGlobals();
  });

  it("lists tickets, exposes filters, and changes pages", async () => {
    const user = userEvent.setup();
    const fetchMock = installFetchMock((url) => {
      if (url.includes("/categories")) {
        return mockFetchResponse({
          data: [{ id: categoryId, name: "Technical Support" }],
          message: "Categories retrieved",
        });
      }
      if (url.includes("/tickets")) {
        return mockFetchResponse({
          data: [createTicket()],
          pagination: { page: 1, page_size: 10, total_items: 12, total_pages: 2 },
        });
      }
      return mockFetchResponse({ data: [] });
    });

    renderWithRouter(
      <Routes>
        <Route path="/" element={<TicketListPage />} />
      </Routes>,
    );

    expect(await screen.findByText("Printer is jammed")).toBeInTheDocument();
    expect(screen.getByText("12 tickets")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Status"), "RESOLVED");
    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(([url]) => String(url).includes("status=RESOLVED")),
      ).toBe(true);
    });
  });

  it("shows a loading state while tickets are being fetched", async () => {
    let resolveTickets: ((response: Response) => void) | undefined;
    installFetchMock((url) => {
      if (url.includes("/categories")) {
        return mockFetchResponse({ data: [] });
      }
      if (url.includes("/tickets")) {
        return new Promise<Response>((resolve) => {
          resolveTickets = resolve;
        });
      }
      return mockFetchResponse({ data: [] });
    });

    renderWithRouter(
      <Routes>
        <Route path="/" element={<TicketListPage />} />
      </Routes>,
    );

    expect(await screen.findByText("Loading tickets")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Tickets" })).toHaveAttribute(
      "aria-busy",
      "true",
    );

    resolveTickets?.(
      mockFetchResponse({
        data: [],
        pagination: { page: 1, page_size: 10, total_items: 0, total_pages: 0 },
      }),
    );

    await waitFor(() => {
      expect(screen.queryByText("Loading tickets")).not.toBeInTheDocument();
    });
  });

  it("validates and submits a new ticket without client-supplied ownership", async () => {
    const user = userEvent.setup();
    let createBody: Record<string, unknown> | null = null;
    const fetchMock = installFetchMock((url, init) => {
      if (url.includes("/categories")) {
        return mockFetchResponse({
          data: [{ id: categoryId, name: "Technical Support" }],
          message: "Categories retrieved",
        });
      }
      if (url.includes("/tickets") && init.method === "POST") {
        createBody = JSON.parse(String(init.body)) as Record<string, unknown>;
        return mockFetchResponse(
          {
            data: {
              id: ticketId,
              ticket_number: 1042,
              subject: "Printer is jammed",
              status: "OPEN",
              priority: "MEDIUM",
              created_at: "2026-11-21T10:00:00Z",
            },
            message: "Ticket created successfully",
          },
          201,
        );
      }
      return mockFetchResponse({ data: [] });
    });

    renderWithRouter(
      <Routes>
        <Route path="/customer/tickets/new" element={<TicketCreatePage />} />
      </Routes>,
      "/customer/tickets/new",
    );

    await user.click(await screen.findByRole("button", { name: "Create ticket" }));
    expect(await screen.findByText("Subject must be at least 5 characters")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Subject"), "Printer is jammed");
    await user.type(
      screen.getByLabelText("Description"),
      "The printer shows a persistent paper jam error.",
    );
    await user.selectOptions(screen.getByLabelText("Category"), categoryId);
    await user.click(screen.getByRole("button", { name: "Create ticket" }));

    await waitFor(() => {
      expect(createBody).not.toBeNull();
    });
    expect(createBody).toMatchObject({
      subject: "Printer is jammed",
      category_id: categoryId,
      priority: "MEDIUM",
    });
    expect(createBody).not.toHaveProperty("customer_id");
    expect(fetchMock).toHaveBeenCalled();
  });

  it("renders public messages only and never exposes internal note content", async () => {
    installAuthenticatedFetchMock((url) => {
      if (url.includes(`/tickets/${ticketId}`)) {
        return mockFetchResponse({
          data: {
            ...createDetail(),
            internal_notes: [
              {
                id: "55555555-5555-4555-8555-555555555555",
                note: "SECRET_INTERNAL_NOTE",
              },
            ],
          },
          message: "Ticket retrieved successfully",
        });
      }
      return mockFetchResponse({ data: [] });
    });

    await act(async () => {
      renderWithAuth(
        <Routes>
          <Route
            path="/customer/tickets/:ticketId"
            element={<TicketDetailPage />}
          />
        </Routes>,
        `/customer/tickets/${ticketId}`,
      );
    });

    expect(await screen.findByText("I have tried clearing the tray twice.")).toBeInTheDocument();
    expect(screen.queryByText("SECRET_INTERNAL_NOTE")).not.toBeInTheDocument();
    expect(screen.queryByText(/internal note/i)).not.toBeInTheDocument();
  });

  it("posts public replies and reopens resolved tickets", async () => {
    const user = userEvent.setup();
    let replyBody: Record<string, unknown> | null = null;
    let reopenCalled = false;
    installAuthenticatedFetchMock((url, init) => {
      if (url.includes(`/tickets/${ticketId}/messages`) && init.method === "POST") {
        replyBody = JSON.parse(String(init.body)) as Record<string, unknown>;
        return mockFetchResponse(
          {
            data: {
              id: "66666666-6666-4666-8666-666666666666",
              sender_id: customerUser.id,
              sender_name: "Ada Lovelace",
              message: "Any update?",
              created_at: "2026-11-22T10:00:00Z",
            },
            message: "Message added successfully",
          },
          201,
        );
      }
      if (url.includes(`/tickets/${ticketId}/reopen`)) {
        reopenCalled = true;
        return mockFetchResponse({
          data: createDetail({ status: "OPEN" }),
          message: "Ticket reopened successfully",
        });
      }
      if (url.includes(`/tickets/${ticketId}`)) {
        return mockFetchResponse({
          data: createDetail({ status: "RESOLVED" }),
          message: "Ticket retrieved successfully",
        });
      }
      return mockFetchResponse({ data: [] });
    });

    await act(async () => {
      renderWithAuth(
        <Routes>
          <Route
            path="/customer/tickets/:ticketId"
            element={<TicketDetailPage />}
          />
        </Routes>,
        `/customer/tickets/${ticketId}`,
      );
    });

    await user.type(
      await screen.findByLabelText("Your message"),
      "Any update?",
    );
    await user.click(screen.getByRole("button", { name: "Send reply" }));
    await waitFor(() => {
      expect(replyBody).toEqual({ message: "Any update?" });
    });

    await user.click(screen.getByRole("button", { name: "Reopen ticket" }));
    await waitFor(() => {
      expect(reopenCalled).toBe(true);
    });
  });
});
