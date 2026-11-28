import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TicketControls } from "@/features/agent/ticket-controls";
import { apiClient } from "@/services/api-client";
import { installFetchMock, mockFetchResponse } from "@/test/fetch";
import { renderWithRouter } from "@/test/render";

const ticketId = "33333333-3333-4333-8333-333333333333";

describe("agent ticket controls", () => {
  beforeEach(() => {
    apiClient.setAccessToken("test-access-token");
  });

  afterEach(() => {
    apiClient.setAccessToken(null);
    vi.unstubAllGlobals();
  });

  it("sends allowed status transitions and priority changes", async () => {
    const user = userEvent.setup();
    const fetchMock = installFetchMock((url) => {
      if (url.includes(`/tickets/${ticketId}/status`)) {
        return mockFetchResponse({ data: {}, message: "Status updated" });
      }
      if (url.includes(`/tickets/${ticketId}/priority`)) {
        return mockFetchResponse({ data: {}, message: "Priority updated" });
      }
      return mockFetchResponse({ data: {} });
    });

    renderWithRouter(
      <TicketControls ticketId={ticketId} status="OPEN" priority="MEDIUM" />,
    );

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Status" }),
      "IN_PROGRESS",
    );
    await user.click(screen.getByRole("button", { name: "Update status" }));

    await waitFor(() => {
      const call = fetchMock.mock.calls.find(
        ([url, init]) =>
          String(url).includes(`/tickets/${ticketId}/status`) &&
          init?.method === "PATCH",
      );
      expect(call).toBeDefined();
      expect(JSON.parse(String(call?.[1]?.body))).toMatchObject({
        status: "IN_PROGRESS",
      });
    });

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Priority" }),
      "HIGH",
    );
    await user.click(screen.getByRole("button", { name: "Update priority" }));

    await waitFor(() => {
      const call = fetchMock.mock.calls.find(
        ([url, init]) =>
          String(url).includes(`/tickets/${ticketId}/priority`) &&
          init?.method === "PATCH",
      );
      expect(call).toBeDefined();
      expect(JSON.parse(String(call?.[1]?.body))).toEqual({ priority: "HIGH" });
    });
  });
});
