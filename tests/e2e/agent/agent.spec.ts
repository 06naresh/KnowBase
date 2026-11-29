import { expect, test, type Page, type Route } from "@playwright/test";

const agentId = "22222222-2222-4222-8222-222222222222";
const ticketId = "33333333-3333-4333-8333-333333333333";
const categoryId = "55555555-5555-4555-8555-555555555555";
const noteId = "44444444-4444-4444-8444-444444444444";
const notificationId = "77777777-7777-4777-8777-777777777777";

const agent = {
  id: agentId,
  first_name: "Grace",
  last_name: "Hopper",
  email: "grace@example.com",
  role: "AGENT",
};

const customer = {
  id: "11111111-1111-4111-8111-111111111111",
  first_name: "Ada",
  last_name: "Lovelace",
  email: "ada@example.com",
  role: "CUSTOMER",
};

const pagination = {
  page: 1,
  page_size: 10,
  total_items: 1,
  total_pages: 1,
};

async function jsonResponse(
  route: Route,
  body: unknown,
  status = 200,
): Promise<void> {
  await route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });
}

async function mockAuthenticatedRefresh(page: Page, user: typeof agent | typeof customer) {
  await page.route(/\/api\/v1\/auth\/refresh/, (route) =>
    jsonResponse(route, {
      data: {
        access_token: "e2e-access-token",
        token_type: "bearer",
        expires_in: 900,
        user,
      },
    }),
  );
}

function notification() {
  return {
    id: notificationId,
    title: "Ticket assigned to you",
    message: "You were assigned to a support ticket.",
    notification_type: "TICKET_ASSIGNED",
    related_ticket_id: ticketId,
    is_read: false,
    created_at: "2026-11-21T10:00:00Z",
    read_at: null,
  };
}

async function mockNotifications(page: Page): Promise<void> {
  await page.route(/\/api\/v1\/notifications/, (route) =>
    jsonResponse(route, {
      data: [notification()],
      pagination: { ...pagination, page: 1, page_size: 10 },
    }),
  );
}

function assignment(assignedTo: string | null) {
  return {
    id: "66666666-6666-4666-8666-666666666666",
    assigned_to: assignedTo,
    assigned_to_name: assignedTo === agentId ? "Grace Hopper" : null,
    assigned_by: agentId,
    assigned_by_name: "Grace Hopper",
    assigned_at: "2026-11-21T10:00:00Z",
    unassigned_at: null,
    assignment_note: null,
  };
}

function ticket(overrides: Record<string, unknown> = {}) {
  return {
    id: ticketId,
    ticket_number: 1042,
    subject: "Printer is jammed",
    description: "The office printer has a persistent paper jam error.",
    status: "OPEN",
    priority: "MEDIUM",
    category: { id: categoryId, name: "Technical Support" },
    customer,
    current_assignment: null,
    created_at: "2026-11-20T10:00:00Z",
    updated_at: "2026-11-21T10:00:00Z",
    resolved_at: null,
    closed_at: null,
    ...overrides,
  };
}

function ticketDetail(overrides: Record<string, unknown> = {}) {
  return {
    ...ticket(),
    messages: [],
    attachments: [],
    ...overrides,
  };
}

test("agent can work a ticket from a filtered queue", async ({ page }) => {
  await page.route(/\/api\/v1\/auth\/refresh/, (route) =>
    jsonResponse(
      route,
      {
        error: {
          code: "AUTHENTICATION_REQUIRED",
          message: "No active session",
          details: [],
        },
      },
      401,
    ),
  );
  await page.route(/\/api\/v1\/auth\/login/, (route) =>
    jsonResponse(route, {
      data: {
        access_token: "e2e-access-token",
        token_type: "bearer",
        expires_in: 900,
        user: agent,
      },
    }),
  );
  await page.route(/\/api\/v1\/categories/, (route) =>
    jsonResponse(route, {
      data: [{ id: categoryId, name: "Technical Support" }],
      message: "Ticket categories retrieved successfully",
    }),
  );

  let currentTicket = ticket();
  const publicMessages: Array<Record<string, unknown>> = [];
  const notes: Array<Record<string, unknown>> = [];

  await page.route(/\/api\/v1\/tickets/, (route) => {
    const url = route.request().url();
    const method = route.request().method();

    if (method === "POST" && url.includes("/assignments/accept")) {
      currentTicket = ticket({ current_assignment: assignment(agentId) });
      return jsonResponse(
        route,
        { data: assignment(agentId), message: "Ticket accepted successfully" },
        201,
      );
    }

    if (
      method === "POST" &&
      url.endsWith(`/tickets/${ticketId}/messages`)
    ) {
      const body = route.request().postDataJSON() as { message: string };
      publicMessages.push({
        id: "77777777-7777-4777-8777-777777777777",
        sender_id: agentId,
        sender_name: "Grace Hopper",
        message: body.message,
        created_at: "2026-11-22T10:00:00Z",
      });
      return jsonResponse(
        route,
        { data: publicMessages[publicMessages.length - 1], message: "Message added successfully" },
        201,
      );
    }

    if (
      method === "POST" &&
      url.endsWith(`/tickets/${ticketId}/internal-notes`)
    ) {
      const body = route.request().postDataJSON() as { note: string };
      notes.push({
        id: noteId,
        author_id: agentId,
        author_name: "Grace Hopper",
        note: body.note,
        created_at: "2026-11-22T10:00:00Z",
      });
      return jsonResponse(
        route,
        { data: notes[notes.length - 1], message: "Internal note added successfully" },
        201,
      );
    }

    if (method === "PATCH" && url.endsWith(`/tickets/${ticketId}/status`)) {
      currentTicket = { ...currentTicket, status: "IN_PROGRESS" };
      return jsonResponse(route, {
        data: ticketDetail(currentTicket),
        message: "Ticket status updated successfully",
      });
    }

    if (method === "PATCH" && url.endsWith(`/tickets/${ticketId}/priority`)) {
      currentTicket = { ...currentTicket, priority: "HIGH" };
      return jsonResponse(route, {
        data: ticketDetail(currentTicket),
        message: "Ticket priority updated successfully",
      });
    }

    if (url.endsWith(`/tickets/${ticketId}/internal-notes`)) {
      return jsonResponse(route, {
        data: notes,
        message: "Internal notes retrieved successfully",
      });
    }

    if (url.endsWith(`/tickets/${ticketId}/assignments`)) {
      const data = currentTicket.current_assignment
        ? [currentTicket.current_assignment]
        : [];
      return jsonResponse(route, { data, message: "Assignment history retrieved successfully" });
    }

    if (url.endsWith(`/tickets/${ticketId}/history`)) {
      return jsonResponse(route, {
        data: { status_changes: [], assignment_changes: [], priority_changes: [] },
        message: "Ticket history retrieved successfully",
      });
    }

    if (url.endsWith(`/tickets/${ticketId}`)) {
      return jsonResponse(route, {
        data: ticketDetail({
          ...currentTicket,
          messages: publicMessages,
          attachments: [],
        }),
        message: "Ticket retrieved successfully",
      });
    }

    return jsonResponse(route, { data: [ticket(currentTicket)], pagination });
  });

  await page.goto("/login");
  await page.getByLabel("Email address").fill("grace@example.com");
  await page.getByLabel("Password", { exact: true }).fill("ExamplePassword123!");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page).toHaveURL(/\/agent\/dashboard$/);
  await expect(
    page.getByRole("heading", { name: "Agent dashboard" }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Ticket queue" }).click();
  await expect(page.getByRole("heading", { name: "Ticket queue" })).toBeVisible();

  await page.getByLabel("Status").selectOption("OPEN");
  await page.getByRole("link", { name: "Printer is jammed" }).click();

  await expect(
    page.getByRole("heading", { name: "Public conversation" }),
  ).toBeVisible();
  await expect(
    page.getByText("Internal note — visible only to the support team."),
  ).toBeVisible();

  await page.getByRole("button", { name: "Accept ticket" }).click();
  await expect(
    page.getByRole("button", { name: "Accept ticket" }),
  ).toHaveCount(0);

  await page.getByLabel("Your public reply").fill("I am investigating now.");
  await page.getByRole("button", { name: "Send public reply" }).click();
  await expect(page.getByText("I am investigating now.")).toBeVisible();

  await page
    .getByLabel("Add an internal note")
    .fill("Check known issue KB-17");
  await page.getByRole("button", { name: "Add internal note" }).click();
  await expect(page.getByText("Check known issue KB-17")).toBeVisible();

  await page.getByRole("combobox", { name: "Status" }).selectOption("IN_PROGRESS");
  await page.getByRole("button", { name: "Update status" }).click();
  await expect(page.getByText("In progress", { exact: true }).first()).toBeVisible();

  await page.getByRole("combobox", { name: "Priority" }).selectOption("HIGH");
  await page.getByRole("button", { name: "Update priority" }).click();
  await expect(page.getByText("High priority", { exact: true }).first()).toBeVisible();
});

test("non-agent users cannot access the agent portal", async ({ page }) => {
  await mockAuthenticatedRefresh(page, customer);
  await page.route(/\/api\/v1\/knowledge\/articles/, (route) =>
    jsonResponse(route, {
      data: [],
      pagination: { page: 1, page_size: 3, total_items: 0, total_pages: 0 },
    }),
  );

  await page.goto("/agent/tickets");

  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole("heading", {
      name: /Find answers and get back to what matters/i,
    }),
  ).toBeVisible();
  await expect(
    page.getByText("Internal note — visible only to the support team."),
  ).toHaveCount(0);
});

test("agent unread bell links to the notification inbox", async ({ page }) => {
  await mockAuthenticatedRefresh(page, agent);
  await mockNotifications(page);

  await page.goto("/agent/notifications");

  const bell = page.getByRole("link", {
    name: /Agent notifications, 1 unread notification/,
  });
  await expect(bell).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Agent notifications" }),
  ).toBeVisible();
  await expect(page.getByText("Ticket assigned to you")).toBeVisible();
});
