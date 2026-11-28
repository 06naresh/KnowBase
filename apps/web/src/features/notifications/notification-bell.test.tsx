import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Route, Routes } from "react-router-dom";

import { NotificationBell } from "@/features/notifications/notification-bell";
import { apiClient } from "@/services/api-client";
import { installFetchMock, mockFetchResponse } from "@/test/fetch";
import { renderWithRouter } from "@/test/render";

function unreadResponse(totalItems: number) {
  return mockFetchResponse({
    data: [],
    pagination: {
      page: 1,
      page_size: 1,
      total_items: totalItems,
      total_pages: totalItems,
    },
  });
}

describe("NotificationBell", () => {
  beforeEach(() => {
    apiClient.setAccessToken("test-access-token");
  });

  afterEach(() => {
    apiClient.setAccessToken(null);
    vi.unstubAllGlobals();
  });

  it("derives the unread count from the documented notification list API", async () => {
    const fetchMock = installFetchMock((url) => {
      if (url.includes("/notifications?")) {
        return unreadResponse(2);
      }
      return mockFetchResponse({ data: [] });
    });

    renderWithRouter(
      <Routes>
        <Route
          path="/customer/dashboard"
          element={
            <NotificationBell
              role="customer"
              to="/customer/notifications"
              label="Customer notifications"
            />
          }
        />
        <Route
          path="/customer/notifications"
          element={<p>Customer notification inbox</p>}
        />
      </Routes>,
      "/customer/dashboard",
    );

    const bell = await screen.findByRole("link", {
      name: /Customer notifications, 2 unread notifications/,
    });
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some(
        ([url]) =>
          String(url).includes("is_read=false") &&
          String(url).includes("page_size=1"),
      ),
    ).toBe(true);

    await userEvent.setup().click(bell);
    expect(
      await screen.findByText("Customer notification inbox"),
    ).toBeInTheDocument();
  });

  it("does not render a badge when there are no unread notifications", async () => {
    installFetchMock((url) => {
      if (url.includes("/notifications?")) {
        return unreadResponse(0);
      }
      return mockFetchResponse({ data: [] });
    });

    renderWithRouter(
      <NotificationBell
        role="agent"
        to="/agent/notifications"
        label="Agent notifications"
      />,
    );

    expect(
      await screen.findByRole("link", {
        name: /Agent notifications, 0 unread notifications/,
      }),
    ).toBeInTheDocument();
    expect(screen.queryByText("0")).not.toBeInTheDocument();
  });
});
