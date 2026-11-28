import { act, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AdminDashboardPage } from "@/pages/admin/AdminDashboardPage";
import {
  adminUser,
  errorBody,
  installAuthenticatedFetchMock,
  mockFetchResponse,
} from "@/test/fetch";
import { renderWithAuth } from "@/test/render";

const metrics = {
  total_tickets: 42,
  open_tickets: 7,
  in_progress_tickets: 5,
  waiting_for_customer_tickets: 3,
  resolved_tickets: 20,
  closed_tickets: 7,
  unassigned_tickets: 4,
  high_priority_tickets: 6,
  total_users: 90,
  active_users: 80,
  published_articles: 12,
  published_faqs: 9,
};

const userSummary = {
  total_users: 90,
  active_users: 80,
  inactive_users: 8,
  deleted_users: 2,
  users_by_role: { CUSTOMER: 70, AGENT: 15, ADMIN: 5 },
};

const ticketSummary = {
  total_tickets: 42,
  open_tickets: 7,
  in_progress_tickets: 5,
  waiting_for_customer_tickets: 3,
  resolved_tickets: 20,
  closed_tickets: 7,
  unassigned_tickets: 4,
  high_priority_tickets: 6,
};

const statistics = {
  tickets_by_status: {
    OPEN: 7,
    IN_PROGRESS: 5,
    WAITING_FOR_CUSTOMER: 3,
    RESOLVED: 20,
    CLOSED: 7,
  },
  tickets_by_priority: { LOW: 10, MEDIUM: 18, HIGH: 8, URGENT: 6 },
  tickets_by_category: [],
  agent_workload: [],
  average_resolution_hours: 4.5,
};

const agentReport = {
  agents: [
    {
      agent_id: "22222222-2222-4222-8222-222222222222",
      name: "Grace Hopper",
      assigned_count: 12,
      resolved_count: 9,
    },
  ],
};

const categoryReport = {
  categories: [
    {
      category_id: "55555555-5555-4555-8555-555555555555",
      name: "Technical Support",
      ticket_count: 18,
    },
  ],
};

function expectMetric(label: string, value: string | number) {
  const labelElement = screen.getByText(label);
  const card = labelElement.closest("[data-metric]");
  expect(card).not.toBeNull();
  expect(within(card as HTMLElement).getByText(String(value))).toBeInTheDocument();
}

function installDashboardMock() {
  return installAuthenticatedFetchMock(
    (url) => {
      if (url.includes("/admin/dashboard")) {
        return mockFetchResponse({ data: metrics, message: "Metrics retrieved" });
      }
      if (url.includes("/admin/users/summary")) {
        return mockFetchResponse({ data: userSummary, message: "User summary retrieved" });
      }
      if (url.includes("/admin/tickets/summary")) {
        return mockFetchResponse({ data: ticketSummary, message: "Ticket summary retrieved" });
      }
      if (url.includes("/admin/statistics")) {
        return mockFetchResponse({ data: statistics, message: "Statistics retrieved" });
      }
      if (url.includes("/reports/agents")) {
        return mockFetchResponse({ data: agentReport, message: "Agent report retrieved" });
      }
      if (url.includes("/reports/categories")) {
        return mockFetchResponse({ data: categoryReport, message: "Category report retrieved" });
      }
      return mockFetchResponse({ data: [] });
    },
    adminUser,
  );
}

describe("admin dashboard", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("loads all admin reports and displays supported counts", async () => {
    const fetchMock = installDashboardMock();

    await act(async () => {
      renderWithAuth(<AdminDashboardPage />, "/admin/dashboard");
    });

    expect(
      await screen.findByRole("heading", { name: "Admin dashboard" }),
    ).toBeInTheDocument();

    expectMetric("Total tickets", 42);
    expectMetric("Open", 7);
    expectMetric("In progress", 5);
    expectMetric("Waiting for customer", 3);
    expectMetric("Resolved", 20);
    expectMetric("Closed", 7);
    expectMetric("Total users", 90);
    expectMetric("Active users", 80);
    expectMetric("Administrators", 5);
    expectMetric("Published articles", 12);
    expectMetric("Published FAQs", 9);
    expectMetric("Average resolution time", "4.5 hours");

    expect(screen.getByText("Technical Support")).toBeInTheDocument();
    expect(screen.getByText("18 tickets")).toBeInTheDocument();
    expect(screen.getByText("Grace Hopper")).toBeInTheDocument();
    expect(screen.getByText("12 assigned · 9 resolved")).toBeInTheDocument();

    for (const path of [
      "/admin/dashboard",
      "/admin/users/summary",
      "/admin/tickets/summary",
      "/admin/statistics",
      "/reports/agents",
      "/reports/categories",
    ]) {
      expect(
        fetchMock.mock.calls.some(([url]) => String(url).includes(path)),
      ).toBe(true);
    }
  });

  it("shows empty states for reports without data", async () => {
    installAuthenticatedFetchMock(
      (url) => {
        if (url.includes("/users/summary")) {
          return mockFetchResponse({
            data: { ...userSummary, users_by_role: { CUSTOMER: 0, AGENT: 0, ADMIN: 0 } },
          });
        }
        if (url.includes("/statistics")) {
          return mockFetchResponse({
            data: { ...statistics, average_resolution_hours: null },
          });
        }
        if (url.includes("/reports/agents")) {
          return mockFetchResponse({ data: { agents: [] } });
        }
        if (url.includes("/reports/categories")) {
          return mockFetchResponse({ data: { categories: [] } });
        }
        if (url.includes("/tickets/summary")) {
          return mockFetchResponse({
            data: {
              ...ticketSummary,
              total_tickets: 0,
              open_tickets: 0,
              in_progress_tickets: 0,
              waiting_for_customer_tickets: 0,
              resolved_tickets: 0,
              closed_tickets: 0,
            },
          });
        }
        if (url.includes("/admin/dashboard")) {
          return mockFetchResponse({ data: metrics });
        }
        return mockFetchResponse({ data: [] });
      },
      adminUser,
    );

    await act(async () => {
      renderWithAuth(<AdminDashboardPage />, "/admin/dashboard");
    });

    expect(
      await screen.findByText("No category data available"),
    ).toBeInTheDocument();
    expect(screen.getByText("No agent workload available")).toBeInTheDocument();
    expectMetric("Average resolution time", "Not available yet");
  });

  it("shows a safe error state when a report request fails", async () => {
    installAuthenticatedFetchMock(
      (url) => {
        if (url.includes("/admin/statistics")) {
          return errorBody("REPORT_FAILED", "Statistics are unavailable.", 500);
        }
        if (url.includes("/admin/dashboard")) {
          return mockFetchResponse({ data: metrics });
        }
        if (url.includes("/users/summary")) {
          return mockFetchResponse({ data: userSummary });
        }
        if (url.includes("/tickets/summary")) {
          return mockFetchResponse({ data: ticketSummary });
        }
        if (url.includes("/reports/agents")) {
          return mockFetchResponse({ data: agentReport });
        }
        if (url.includes("/reports/categories")) {
          return mockFetchResponse({ data: categoryReport });
        }
        return mockFetchResponse({ data: [] });
      },
      adminUser,
    );

    await act(async () => {
      renderWithAuth(<AdminDashboardPage />, "/admin/dashboard");
    });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The admin dashboard could not be loaded.",
    );
  });
});
