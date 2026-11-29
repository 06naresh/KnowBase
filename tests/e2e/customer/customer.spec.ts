import { expect, test, type Page, type Route } from "@playwright/test";

const userId = "11111111-1111-4111-8111-111111111111";
const ticketId = "22222222-2222-4222-8222-222222222222";
const categoryId = "33333333-3333-4333-8333-333333333333";
const notificationId = "88888888-8888-4888-8888-888888888888";
const attachmentId = "77777777-7777-4777-8777-777777777777";

const customer = {
  id: userId,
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

async function mockAuthenticatedRefresh(page: Page): Promise<void> {
  await page.route(/\/api\/v1\/auth\/refresh/, (route) =>
    jsonResponse(route, {
      data: {
        access_token: "e2e-access-token",
        token_type: "bearer",
        expires_in: 900,
        user: customer,
      },
    }),
  );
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

function notification(overrides: Record<string, unknown> = {}) {
  return {
    id: notificationId,
    title: "Ticket updated",
    message: "Support replied to your ticket.",
    notification_type: "TICKET_UPDATED",
    related_ticket_id: ticketId,
    is_read: false,
    created_at: "2026-11-21T10:00:00Z",
    read_at: null,
    ...overrides,
  };
}

test("customer can sign in and reach the dashboard", async ({ page }) => {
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
        user: customer,
      },
    }),
  );
  await page.route(/\/api\/v1\/tickets/, (route) =>
    jsonResponse(route, { data: [], pagination: { ...pagination, total_items: 0, total_pages: 0 } }),
  );
  await page.route(/\/api\/v1\/knowledge\/articles/, (route) =>
    jsonResponse(route, { data: [], pagination: { ...pagination, total_items: 0, total_pages: 0 } }),
  );

  await page.goto("/login");
  await page.getByLabel("Email address").fill("ada@example.com");
  await page.getByLabel("Password", { exact: true }).fill("ExamplePassword123!");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page).toHaveURL(/\/customer\/dashboard$/);
  await expect(
    page.getByRole("heading", { name: "Welcome back, Ada" }),
  ).toBeVisible();
});

test("visitor can register a customer account without a role selector", async ({
  page,
}) => {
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
  let registrationBody: Record<string, unknown> | null = null;
  await page.route(/\/api\/v1\/auth\/register/, (route) => {
    registrationBody = route.request().postDataJSON() as Record<string, unknown>;
    return jsonResponse(
      route,
      {
        data: {
          id: userId,
          first_name: "Ada",
          last_name: "Lovelace",
          email: "ada@example.com",
          role: "CUSTOMER",
        },
        message: "Account created successfully",
      },
      201,
    );
  });

  await page.goto("/register");
  await expect(page.getByLabel("Role")).toHaveCount(0);
  await page.getByLabel("First name").fill("Ada");
  await page.getByLabel("Last name").fill("Lovelace");
  await page.getByLabel("Email address").fill("ada@example.com");
  await page.getByLabel("Password", { exact: true }).fill("ExamplePassword123!");
  await page.getByLabel("Confirm password").fill("ExamplePassword123!");
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(
    page.getByRole("heading", { name: "Account created" }),
  ).toBeVisible();
  expect(registrationBody).not.toHaveProperty("role");
  expect(registrationBody?.email).toBe("ada@example.com");
});

test("customer can create a ticket and open its detail page", async ({
  page,
}) => {
  await mockAuthenticatedRefresh(page);
  await page.route(/\/api\/v1\/categories/, (route) =>
    jsonResponse(route, {
      data: [{ id: categoryId, name: "Technical Support" }],
      message: "Ticket categories retrieved successfully",
    }),
  );
  await page.route(/\/api\/v1\/tickets/, (route) => {
    if (route.request().method() === "POST") {
      return jsonResponse(
        route,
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
    return jsonResponse(route, {
      data: ticketDetail(),
      message: "Ticket retrieved successfully",
    });
  });

  await page.goto("/customer/tickets/new");
  await page.getByLabel("Subject").fill("Printer is jammed");
  await page.getByLabel("Description").fill(
    "The office printer has a persistent paper jam error.",
  );
  await page.getByLabel("Category").selectOption(categoryId);
  await page.getByRole("button", { name: "Create ticket" }).click();

  await expect(page).toHaveURL(new RegExp(`/customer/tickets/${ticketId}$`));
  await expect(
    page.getByRole("heading", { name: "Printer is jammed" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Conversation" }),
  ).toBeVisible();
});

test("customer can list tickets, reply publicly, and reopen a resolved ticket", async ({
  page,
}) => {
  await mockAuthenticatedRefresh(page);
  const messages: Array<{ sender_name: string; message: string }> = [];
  let status = "RESOLVED";

  await page.route(/\/api\/v1\/categories/, (route) =>
    jsonResponse(route, {
      data: [{ id: categoryId, name: "Technical Support" }],
      message: "Ticket categories retrieved successfully",
    }),
  );
  await page.route(/\/api\/v1\/tickets/, (route) => {
    const url = route.request().url();
    const method = route.request().method();

    if (method === "POST" && url.includes("/messages")) {
      const body = route.request().postDataJSON() as { message: string };
      messages.push({ sender_name: "Ada Lovelace", message: body.message });
      return jsonResponse(
        route,
        {
          data: {
            id: "44444444-4444-4444-8444-444444444444",
            sender_id: userId,
            sender_name: "Ada Lovelace",
            message: body.message,
            created_at: "2026-11-22T10:00:00Z",
          },
          message: "Message added successfully",
        },
        201,
      );
    }

    if (method === "POST" && url.includes("/reopen")) {
      status = "OPEN";
      return jsonResponse(route, {
        data: ticketDetail({ status }),
        message: "Ticket reopened successfully",
      });
    }

    if (url.includes(`/tickets/${ticketId}`)) {
      return jsonResponse(route, {
        data: ticketDetail({ status, messages }),
        message: "Ticket retrieved successfully",
      });
    }

    return jsonResponse(route, {
      data: [ticket({ status })],
      pagination,
    });
  });

  await page.goto("/customer/tickets");
  await expect(
    page.getByRole("heading", { name: "My tickets" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Printer is jammed" }).click();

  await page.getByLabel("Your message").fill("Any update?");
  await page.getByRole("button", { name: "Send reply" }).click();
  await expect(page.getByText("Any update?")).toBeVisible();

  await page.getByRole("button", { name: "Reopen ticket" }).click();
  await expect(page.getByText("Open", { exact: true }).first()).toBeVisible();
});

test("customer can update a profile and manage notifications", async ({
  page,
}) => {
  await mockAuthenticatedRefresh(page);
  let profileFirstName = "Ada";
  let markAllReadCalled = false;

  await page.route(/\/api\/v1\/users\/me/, (route) => {
    if (route.request().method() === "PATCH") {
      const body = route.request().postDataJSON() as Record<string, unknown>;
      profileFirstName = String(body.first_name);
      return jsonResponse(route, {
        data: {
          ...customer,
          first_name: profileFirstName,
          is_active: true,
          created_at: "2026-11-01T10:00:00Z",
          is_verified: true,
          updated_at: "2026-11-22T10:00:00Z",
          last_login_at: null,
          deleted_at: null,
          phone: null,
          avatar_url: null,
          timezone: null,
        },
        message: "Profile updated successfully",
      });
    }
    return jsonResponse(route, {
      data: {
        ...customer,
        first_name: profileFirstName,
        is_active: true,
        created_at: "2026-11-01T10:00:00Z",
        is_verified: true,
        updated_at: "2026-11-20T10:00:00Z",
        last_login_at: null,
        deleted_at: null,
        phone: null,
        avatar_url: null,
        timezone: null,
      },
      message: "Profile retrieved",
    });
  });

  await page.route(/\/api\/v1\/notifications/, (route) => {
    const url = route.request().url();
    const method = route.request().method();
    if (method === "PATCH" && url.includes("/read-all")) {
      markAllReadCalled = true;
      return jsonResponse(route, {
        data: { updated_count: 1 },
        message: "Notifications marked as read successfully",
      });
    }
    if (method === "PATCH" && url.includes(`/${notificationId}/read`)) {
      return jsonResponse(route, {
        data: notification({ is_read: true, read_at: "2026-11-22T10:00:00Z" }),
        message: "Notification marked as read successfully",
      });
    }
    return jsonResponse(route, {
      data: [notification()],
      pagination,
    });
  });

  await page.goto("/customer/profile");
  const firstName = page.getByLabel("First name");
  await firstName.fill("Augusta");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Your profile was updated.")).toBeVisible();

  await page.goto("/customer/notifications");
  await expect(
    page.getByRole("link", {
      name: /Customer notifications, 1 unread notification/,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Notifications" }),
  ).toBeVisible();
  await expect(page.getByText("Support replied to your ticket.")).toBeVisible();
  await page.getByRole("button", { name: "Mark all as read" }).click();
  await expect.poll(() => markAllReadCalled).toBe(true);
});

test("customer can upload and download a ticket attachment", async ({
  page,
}) => {
  await mockAuthenticatedRefresh(page);
  const attachments: Array<Record<string, unknown>> = [];

  await page.route(/\/api\/v1\/tickets/, (route) =>
    jsonResponse(route, {
      data: ticketDetail({ attachments }),
      message: "Ticket retrieved successfully",
    }),
  );

  await page.route(/\/api\/v1\/tickets\/[^/]+\/attachments/, (route) => {
    const url = route.request().url();
    if (url.includes("/download")) {
      return route.fulfill({
        status: 200,
        contentType: "application/pdf",
        body: Buffer.from("%PDF-1.4 e2e download"),
      });
    }
    if (route.request().method() === "POST") {
      attachments.push({
        id: attachmentId,
        original_filename: "report.pdf",
        content_type: "application/pdf",
        file_size: 18,
        uploaded_by: userId,
        created_at: "2026-11-22T10:00:00Z",
      });
      return jsonResponse(
        route,
        {
          data: attachments[attachments.length - 1],
          message: "Attachment uploaded successfully",
        },
        201,
      );
    }
    return jsonResponse(route, { data: attachments });
  });

  await page.goto(`/customer/tickets/${ticketId}`);
  await page
    .getByLabel("Add files")
    .setInputFiles({ name: "report.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4") });
  await expect(page.getByText("report.pdf")).toBeVisible();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("report.pdf");
});

test("customer cannot download another customer's attachment", async ({
  page,
}) => {
  await mockAuthenticatedRefresh(page);
  const foreignAttachment = {
    id: attachmentId,
    original_filename: "foreign-report.pdf",
    content_type: "application/pdf",
    file_size: 18,
    uploaded_by: "99999999-9999-4999-8999-999999999999",
    created_at: "2026-11-22T10:00:00Z",
  };

  await page.route(/\/api\/v1\/tickets/, (route) =>
    jsonResponse(route, {
      data: ticketDetail({ attachments: [foreignAttachment] }),
      message: "Ticket retrieved successfully",
    }),
  );

  await page.route(/\/api\/v1\/tickets\/[^/]+\/attachments/, (route) =>
    jsonResponse(
      route,
      {
        error: {
          code: "PERMISSION_DENIED",
          message: "You do not have access to this attachment.",
          details: [],
        },
      },
      403,
    ),
  );

  const downloads: string[] = [];
  page.on("download", (download) => downloads.push(download.suggestedFilename()));

  await page.goto(`/customer/tickets/${ticketId}`);
  await expect(page.getByText("foreign-report.pdf")).toBeVisible();
  await page.getByRole("button", { name: "Download" }).click();

  await expect(
    page.getByText("You do not have access to this attachment."),
  ).toBeVisible();
  expect(downloads).toEqual([]);
});

test("customer cannot view another customer's ticket or internal notes", async ({
  page,
}) => {
  await mockAuthenticatedRefresh(page);
  await page.route(/\/api\/v1\/tickets/, (route) =>
    jsonResponse(
      route,
      {
        error: {
          code: "RESOURCE_NOT_FOUND",
          message: "Ticket not found",
          details: [],
        },
      },
      404,
    ),
  );

  await page.goto(`/customer/tickets/${ticketId}`);
  await expect(
    page.getByText(/This ticket could not be loaded/i),
  ).toBeVisible();
  await expect(page.getByText("SECRET_INTERNAL_NOTE")).toHaveCount(0);
});
