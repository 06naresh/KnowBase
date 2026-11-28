import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AssignmentControls } from "@/features/agent/assignment-controls";
import { apiClient } from "@/services/api-client";
import { installFetchMock, mockFetchResponse } from "@/test/fetch";
import { renderWithRouter } from "@/test/render";

const ticketId = "33333333-3333-4333-8333-333333333333";
const actorId = "22222222-2222-4222-8222-222222222222";
const otherAgentId = "99999999-9999-4999-8999-999999999999";

function assignmentResponse(assignedTo: string) {
  return {
    id: "66666666-6666-4666-8666-666666666666",
    assigned_to: assignedTo,
    assigned_to_name: assignedTo === actorId ? "Grace Hopper" : "Alan Turing",
    assigned_by: actorId,
    assigned_by_name: "Grace Hopper",
    assigned_at: "2026-11-21T10:00:00Z",
    unassigned_at: null,
    assignment_note: null,
  };
}

describe("agent assignment controls", () => {
  beforeEach(() => {
    apiClient.setAccessToken("test-access-token");
  });

  afterEach(() => {
    apiClient.setAccessToken(null);
    vi.unstubAllGlobals();
  });

  it("accepts an unassigned ticket", async () => {
    const user = userEvent.setup();
    const fetchMock = installFetchMock((url, init) => {
      if (
        url.includes(`/tickets/${ticketId}/assignments/accept`) &&
        init.method === "POST"
      ) {
        return mockFetchResponse(
          { data: assignmentResponse(actorId), message: "Ticket accepted" },
          201,
        );
      }
      if (url.includes(`/tickets/${ticketId}/assignments`)) {
        return mockFetchResponse({ data: [], message: "Assignments retrieved" });
      }
      return mockFetchResponse({ data: {} });
    });

    renderWithRouter(
      <AssignmentControls
        ticketId={ticketId}
        actorId={actorId}
        actorName="Grace Hopper"
        currentAssignment={null}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Accept ticket" }));

    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(
          ([url, init]) =>
            String(url).includes(`/tickets/${ticketId}/assignments/accept`) &&
            init?.method === "POST",
        ),
      ).toBe(true);
    });
  });

  it("requires confirmation before reassigning a ticket", async () => {
    const user = userEvent.setup();
    const fetchMock = installFetchMock((url, init) => {
      if (
        url.endsWith(`/tickets/${ticketId}/assignments`) &&
        init.method === "POST"
      ) {
        return mockFetchResponse(
          { data: assignmentResponse(actorId), message: "Ticket assigned" },
          201,
        );
      }
      if (url.includes(`/tickets/${ticketId}/assignments`)) {
        return mockFetchResponse({
          data: [assignmentResponse(otherAgentId)],
          message: "Assignments retrieved",
        });
      }
      return mockFetchResponse({ data: {} });
    });

    renderWithRouter(
      <AssignmentControls
        ticketId={ticketId}
        actorId={actorId}
        actorName="Grace Hopper"
        currentAssignment={assignmentResponse(otherAgentId)}
      />,
    );

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Assign to" }),
      actorId,
    );
    await user.click(screen.getByRole("button", { name: "Assign ticket" }));

    expect(
      screen.getByText(/Reassign this ticket away from Alan Turing/),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Confirm reassignment" }));

    await waitFor(() => {
      const call = fetchMock.mock.calls.find(
        ([url, init]) =>
          String(url).endsWith(`/tickets/${ticketId}/assignments`) &&
          init?.method === "POST",
      );
      expect(call).toBeDefined();
      expect(JSON.parse(String(call?.[1]?.body))).toMatchObject({
        assigned_to: actorId,
      });
    });
  });
});
