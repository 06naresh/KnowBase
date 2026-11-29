import { expect, test, type Page, type Route } from "@playwright/test";

const adminId = "33333333-3333-4333-8333-333333333333";

const admin = {
  id: adminId,
  first_name: "Ada",
  last_name: "Administrator",
  email: "admin@example.com",
  role: "ADMIN",
};

const customer = {
  id: "11111111-1111-4111-8111-111111111111",
  first_name: "Ada",
  last_name: "Lovelace",
  email: "ada@example.com",
  role: "CUSTOMER",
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

async function mockAuthenticatedRefresh(page: Page, user: typeof admin | typeof customer) {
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

const metrics = {
  total_tickets: 12,
  open_tickets: 4,
  in_progress_tickets: 3,
  waiting_for_customer_tickets: 2,
  resolved_tickets: 2,
  closed_tickets: 1,
  unassigned_tickets: 5,
  high_priority_tickets: 3,
  total_users: 8,
  active_users: 7,
  published_articles: 6,
  published_faqs: 5,
};

test("admin sign-in opens the admin dashboard", async ({ page }) => {
  await mockAuthenticatedRefresh(page, customer);
  await page.route(/\/api\/v1\/auth\/login/, (route) =>
    jsonResponse(route, {
      data: {
        access_token: "e2e-access-token",
        token_type: "bearer",
        expires_in: 900,
        user: admin,
      },
    }),
  );
  await page.route(/\/api\/v1\/admin\/dashboard/, (route) =>
    jsonResponse(route, { data: metrics, message: "Dashboard summary" }),
  );
  await page.route(/\/api\/v1\/admin\/users\/summary/, (route) =>
    jsonResponse(route, {
      data: {
        total_users: 8,
        active_users: 7,
        inactive_users: 1,
        deleted_users: 0,
        users_by_role: { CUSTOMER: 5, AGENT: 2, ADMIN: 1 },
      },
      message: "User summary",
    }),
  );
  await page.route(/\/api\/v1\/admin\/tickets\/summary/, (route) =>
    jsonResponse(route, { data: metrics, message: "Ticket summary" }),
  );
  await page.route(/\/api\/v1\/admin\/statistics/, (route) =>
    jsonResponse(route, {
      data: {
        tickets_by_status: {
          OPEN: 4,
          IN_PROGRESS: 3,
          WAITING_FOR_CUSTOMER: 2,
          RESOLVED: 2,
          CLOSED: 1,
        },
        tickets_by_priority: { LOW: 2, MEDIUM: 5, HIGH: 3, URGENT: 2 },
        tickets_by_category: [],
        agent_workload: [],
        average_resolution_hours: 12.5,
      },
      message: "Statistics",
    }),
  );
  await page.route(/\/api\/v1\/reports\/agents/, (route) =>
    jsonResponse(route, { data: { agents: [] }, message: "Agent report" }),
  );
  await page.route(/\/api\/v1\/reports\/categories/, (route) =>
    jsonResponse(route, { data: { categories: [] }, message: "Category report" }),
  );

  await page.goto("/login");
  await page.getByLabel("Email address").fill("admin@example.com");
  await page.getByLabel("Password", { exact: true }).fill("ExamplePassword123!");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page).toHaveURL(/\/admin\/dashboard$/);
  await expect(page.getByRole("navigation", { name: "Admin navigation" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Admin dashboard/i })).toBeVisible();
});

test("non-admin users cannot access the admin portal", async ({ page }) => {
  await mockAuthenticatedRefresh(page, customer);

  await page.goto("/admin/users");

  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole("heading", {
      name: /Find answers and get back to what matters/i,
    }),
  ).toBeVisible();
});
