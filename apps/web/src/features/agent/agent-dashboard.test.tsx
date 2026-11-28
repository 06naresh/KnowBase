import { screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Route, Routes } from "react-router-dom";

import { AgentDashboardPage } from "@/pages/agent/AgentDashboardPage";
import {
  agentUser,
  customerUser,
  installFetchMock,
  mockFetchResponse,
} from "@/test/fetch";
import { renderWithAuth } from "@/test/render";

const categoryId = "55555555-5555-4555-8555-555555555555";

function ticket(overrides: Record<string, unknown> = {}) {
  return {
    id: "33333333-3333-4333-8333-333333333333",
    ticket_number: 1042,
    subject: "Printer is jammed",
    description: "The office printer has a persistent paper jam error.",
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

describe("agent dashboard", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("derives queue counts from authorized ticket results", async () => {
    installFetchMock((url) => {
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
      if (url.includes("/tickets")) {
        return mockFetchResponse({
          data: [
            ticket({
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
            }),
            ticket({
              id: "44444444-4444-4444-8444-444444444444",
              ticket_number: 1043,
              subject: "Password reset help",
              current_assignment: null,
            }),
          ],
          pagination: { page: 1, page_size: 100, total_items: 2, total_pages: 1 },
        });
      }
      return mockFetchResponse({ data: [] });
    });

    renderWithAuth(
      <Routes>
        <Route path="/agent/dashboard" element={<AgentDashboardPage />} />
      </Routes>,
      "/agent/dashboard",
    );

    expect(
      await screen.findByRole("heading", { name: "Agent dashboard" }),
    ).toBeInTheDocument();

    const assignedCard = (await screen.findByText("Assigned to me")).closest("a");
    expect(assignedCard).not.toBeNull();
    expect(within(assignedCard as HTMLElement).getByText("1")).toBeInTheDocument();

    const queueCard = screen.getByText("Available queue").closest("a");
    expect(queueCard).not.toBeNull();
    expect(within(queueCard as HTMLElement).getByText("1")).toBeInTheDocument();

    expect(
      screen.getByRole("link", { name: "Printer is jammed" }),
    ).toBeInTheDocument();
  });
});
