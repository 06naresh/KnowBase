import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Route, Routes } from "react-router-dom";

import { AgentNotificationsPage } from "@/pages/agent/AgentNotificationsPage";
import { apiClient } from "@/services/api-client";
import { installFetchMock, mockFetchResponse } from "@/test/fetch";
import { renderWithRouter } from "@/test/render";

const notificationId = "99999999-9999-4999-8999-999999999999";

function notification(overrides: Record<string, unknown> = {}) {
  return {
    id: notificationId,
    title: "Ticket assigned to you",
    message: "You were assigned to a support ticket.",
    notification_type: "TICKET_ASSIGNED",
    related_ticket_id: "22222222-2222-4222-8222-222222222222",
    is_read: false,
    created_at: "2026-11-21T10:00:00Z",
    read_at: null,
    ...overrides,
  };
}

describe("agent notifications", () => {
  beforeEach(() => {
    apiClient.setAccessToken("test-access-token");
  });

  afterEach(() => {
    apiClient.setAccessToken(null);
    vi.unstubAllGlobals();
  });

  it("lists agent notifications with a ticket deep link", async () => {
    installFetchMock((url) => {
      if (url.includes("/notifications?")) {
        return mockFetchResponse({
          data: [notification()],
          pagination: { page: 1, page_size: 10, total_items: 1, total_pages: 1 },
        });
      }
      return mockFetchResponse({ data: [] });
    });

    renderWithRouter(
      <Routes>
        <Route path="/agent/notifications" element={<AgentNotificationsPage />} />
      </Routes>,
      "/agent/notifications",
    );

    expect(await screen.findByText("Ticket assigned to you")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View ticket" })).toHaveAttribute(
      "href",
      "/agent/tickets/22222222-2222-4222-8222-222222222222",
    );
  });

  it("marks a notification read and refreshes the list", async () => {
    const user = userEvent.setup();
    let isRead = false;
    const fetchMock = installFetchMock((url) => {
      if (url.includes(`/notifications/${notificationId}/read`)) {
        isRead = true;
        return mockFetchResponse({
          data: notification({ is_read: true, read_at: "2026-11-22T10:00:00Z" }),
          message: "Notification marked as read",
        });
      }
      if (url.includes("/notifications?")) {
        return mockFetchResponse({
          data: [notification({ is_read: isRead })],
          pagination: { page: 1, page_size: 10, total_items: 1, total_pages: 1 },
        });
      }
      return mockFetchResponse({ data: [] });
    });

    renderWithRouter(
      <Routes>
        <Route path="/agent/notifications" element={<AgentNotificationsPage />} />
      </Routes>,
      "/agent/notifications",
    );

    await user.click(await screen.findByRole("button", { name: "Mark read" }));
    expect(
      await screen.findByText("Read", { selector: "span" }),
    ).toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some(([url]) =>
        String(url).includes(`/notifications/${notificationId}/read`),
      ),
    ).toBe(true);
  });
});
