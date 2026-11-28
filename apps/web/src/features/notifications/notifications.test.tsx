import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Route, Routes } from "react-router-dom";

import { NotificationsPage } from "@/pages/customer/NotificationsPage";
import { apiClient } from "@/services/api-client";
import { installFetchMock, mockFetchResponse } from "@/test/fetch";
import { renderWithRouter } from "@/test/render";

const notificationId = "88888888-8888-4888-8888-888888888888";

function notification(overrides: Record<string, unknown> = {}) {
  return {
    id: notificationId,
    title: "Ticket updated",
    message: "Support replied to your ticket.",
    notification_type: "TICKET_UPDATED",
    related_ticket_id: "22222222-2222-4222-8222-222222222222",
    is_read: false,
    created_at: "2026-11-21T10:00:00Z",
    read_at: null,
    ...overrides,
  };
}

describe("customer notifications", () => {
  beforeEach(() => {
    apiClient.setAccessToken("test-access-token");
  });

  afterEach(() => {
    apiClient.setAccessToken(null);
    vi.unstubAllGlobals();
  });

  it("lists notifications and filters by read status", async () => {
    const user = userEvent.setup();
    const fetchMock = installFetchMock((url) => {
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
        <Route path="/customer/notifications" element={<NotificationsPage />} />
      </Routes>,
      "/customer/notifications",
    );

    expect(await screen.findByText("Ticket updated")).toBeInTheDocument();
    expect(screen.getAllByText("Unread").length).toBeGreaterThan(0);

    await user.selectOptions(screen.getByLabelText("Show"), "unread");
    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(([url]) => String(url).includes("is_read=false")),
      ).toBe(true);
    });
  });

  it("marks notifications read and all notifications read", async () => {
    const user = userEvent.setup();
    const fetchMock = installFetchMock((url) => {
      if (url.includes(`/notifications/${notificationId}/read`)) {
        return mockFetchResponse({
          data: notification({ is_read: true, read_at: "2026-11-22T10:00:00Z" }),
          message: "Notification marked as read",
        });
      }
      if (url.includes("/notifications/read-all")) {
        return mockFetchResponse({
          data: { updated_count: 1 },
          message: "All notifications marked as read",
        });
      }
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
        <Route path="/customer/notifications" element={<NotificationsPage />} />
      </Routes>,
      "/customer/notifications",
    );

    await user.click(await screen.findByRole("button", { name: "Mark read" }));
    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(([url]) =>
          String(url).includes(`/notifications/${notificationId}/read`),
        ),
      ).toBe(true);
    });

    await user.click(screen.getByRole("button", { name: "Mark all as read" }));
    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(([url]) =>
          String(url).includes("/notifications/read-all"),
        ),
      ).toBe(true);
    });
  });
});
