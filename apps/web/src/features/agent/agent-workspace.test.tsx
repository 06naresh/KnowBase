import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Route, Routes } from "react-router-dom";

import { AgentTicketWorkspacePage } from "@/pages/agent/AgentTicketWorkspacePage";
import {
  agentUser,
  customerUser,
  installFetchMock,
  mockFetchResponse,
} from "@/test/fetch";
import { renderWithAuth } from "@/test/render";

const ticketId = "33333333-3333-4333-8333-333333333333";
const noteId = "44444444-4444-4444-8444-444444444444";

function ticketDetail() {
  return {
    id: ticketId,
    ticket_number: 1042,
    subject: "Printer is jammed",
    description: "The office printer has a persistent paper jam error.",
    status: "OPEN",
    priority: "MEDIUM",
    category: { id: "55555555-5555-4555-8555-555555555555", name: "Technical Support" },
    customer: customerUser,
    current_assignment: {
      id: "66666666-6666-4666-8666-666666666666",
      assigned_to: agentUser.id,
      assigned_to_name: "Grace Hopper",
      assigned_by: agentUser.id,
      assigned_by_name: "Grace Hopper",
      assigned_at: "2026-11-21T10:00:00Z",
      unassigned_at: null,
      assignment_note: null,
    },
    created_at: "2026-11-20T10:00:00Z",
    updated_at: "2026-11-21T10:00:00Z",
    resolved_at: null,
    closed_at: null,
    messages: [
      {
        id: "77777777-7777-4777-8777-777777777777",
        sender_id: customerUser.id,
        sender_name: "Ada Lovelace",
        message: "The jam appeared after the update.",
        created_at: "2026-11-21T09:30:00Z",
      },
    ],
    attachments: [],
  };
}

describe("agent ticket workspace", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("keeps internal notes separate from the public conversation", async () => {
    const user = userEvent.setup();
    const fetchMock = installFetchMock((url, init) => {
      if (url.includes("/auth/refresh")) {
        return mockFetchResponse({
          data: {
            access_token: "test-access-token",
            token_type: "bearer",
            expires_in: 900,
            user: agentUser,
          },
        });
      }
      if (url.includes(`/tickets/${ticketId}/internal-notes`)) {
        if (init.method === "POST") {
          const body = JSON.parse(String(init.body)) as { note: string };
          return mockFetchResponse(
            {
              data: {
                id: noteId,
                author_id: agentUser.id,
                author_name: "Grace Hopper",
                note: body.note,
                created_at: "2026-11-22T10:00:00Z",
              },
              message: "Internal note added successfully",
            },
            201,
          );
        }
        return mockFetchResponse({
          data: [
            {
              id: noteId,
              author_id: agentUser.id,
              author_name: "Grace Hopper",
              note: "Existing private note",
              created_at: "2026-11-21T11:00:00Z",
            },
          ],
          message: "Internal notes retrieved successfully",
        });
      }
      if (url.includes(`/tickets/${ticketId}/assignments`)) {
        return mockFetchResponse({ data: [], message: "Assignments retrieved" });
      }
      if (url.includes(`/tickets/${ticketId}/history`)) {
        return mockFetchResponse({
          data: {
            status_changes: [],
            assignment_changes: [],
            priority_changes: [],
          },
          message: "History retrieved",
        });
      }
      if (url.endsWith(`/tickets/${ticketId}`)) {
        return mockFetchResponse({
          data: ticketDetail(),
          message: "Ticket retrieved successfully",
        });
      }
      return mockFetchResponse({ data: [] });
    });

    renderWithAuth(
      <Routes>
        <Route
          path="/agent/tickets/:ticketId"
          element={<AgentTicketWorkspacePage />}
        />
      </Routes>,
      `/agent/tickets/${ticketId}`,
    );

    expect(
      await screen.findByRole("heading", { name: "Printer is jammed" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Public conversation" }),
    ).toBeInTheDocument();
    expect(screen.getByText("The jam appeared after the update.")).toBeInTheDocument();
    expect(
      screen.getByText("Internal note — visible only to the support team."),
    ).toBeInTheDocument();
    expect(await screen.findByText("Existing private note")).toBeInTheDocument();

    await user.type(
      screen.getByRole("textbox", { name: "Add an internal note" }),
      "Follow up with the customer",
    );
    await user.click(screen.getByRole("button", { name: "Add internal note" }));

    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(
          ([url, init]) =>
            String(url).includes(`/tickets/${ticketId}/internal-notes`) &&
            init?.method === "POST" &&
            String(init?.body).includes("Follow up with the customer"),
        ),
      ).toBe(true);
    });
  });
});
