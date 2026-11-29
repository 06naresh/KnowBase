import { expect, test, type Page, type Route } from "@playwright/test";

test.describe.configure({ mode: "serial" });

const adminId = "33333333-3333-4333-8333-333333333333";
const targetId = "44444444-4444-4444-8444-444444444444";

const admin = {
  id: adminId,
  first_name: "Ada",
  last_name: "Administrator",
  email: "admin@example.com",
  role: "ADMIN",
};

const target = {
  id: targetId,
  first_name: "Grace",
  last_name: "Hopper",
  email: "grace@example.com",
  role: "AGENT",
  is_active: true,
  created_at: "2026-11-01T10:00:00Z",
  is_verified: true,
  updated_at: "2026-11-20T10:00:00Z",
  last_login_at: "2026-11-21T10:00:00Z",
  deleted_at: null,
  phone: null,
  avatar_url: null,
  timezone: null,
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

async function mockAdminApis(
  page: Page,
  createdRoles: string[],
  auditActions: string[],
): Promise<void> {
  await page.route(/\/api\/v1\/auth\/refresh/, (route) =>
    jsonResponse(route, {
      data: {
        access_token: "e2e-access-token",
        token_type: "bearer",
        expires_in: 900,
        user: admin,
      },
    }),
  );

  await page.route(/\/api\/v1\/users(\?|$)/, (route) =>
    jsonResponse(route, { data: [target], pagination }),
  );

  await page.route(/\/api\/v1\/users\/[^/?]+\/role/, (route) => {
    const role = (route.request().postDataJSON() as { role: string }).role;
    auditActions.push("USER_ROLE_CHANGED");
    return jsonResponse(route, {
      data: { ...target, role },
      message: "Role updated successfully",
    });
  });

  await page.route(/\/api\/v1\/users\/[^/?]+\/status/, (route) => {
    const isActive = (route.request().postDataJSON() as { is_active: boolean })
      .is_active;
    auditActions.push(isActive ? "USER_ACTIVATED" : "USER_DEACTIVATED");
    return jsonResponse(route, {
      data: { ...target, is_active: isActive },
      message: "Account status updated successfully",
    });
  });

  await page.route(/\/api\/v1\/users\/[^/?]+$/, (route) =>
    jsonResponse(route, { data: target, message: "User retrieved successfully" }),
  );

  await page.route(/\/api\/v1\/admin\/users(\?|$)/, (route) => {
    const body = route.request().postDataJSON() as {
      role: string;
      email: string;
    };
    createdRoles.push(body.role);
    auditActions.push(body.role === "ADMIN" ? "ADMIN_CREATED" : "USER_CREATED");
    return jsonResponse(
      route,
      { data: { ...target, role: body.role, email: body.email }, message: "Account created" },
      201,
    );
  });

  await page.route(/\/api\/v1\/audit-logs(\?|$)/, (route) =>
    jsonResponse(route, {
      data: auditActions.map((action, index) => ({
        id: `55555555-5555-4555-8555-${String(index).padStart(12, "0")}`,
        action,
        actor_email: admin.email,
        target_type: "user",
        target_id: targetId,
        details: {},
        created_at: "2026-11-22T10:00:00Z",
      })),
      pagination: {
        ...pagination,
        total_items: auditActions.length,
        total_pages: Math.max(1, auditActions.length),
      },
    }),
  );
}

test("admin can manage accounts and review their audit events", async ({
  page,
}) => {
  const createdRoles: string[] = [];
  const auditActions: string[] = [];
  await mockAdminApis(page, createdRoles, auditActions);

  await page.goto("/admin/users");
  await expect(
    page.getByRole("heading", { name: "User directory" }),
  ).toBeVisible();
  await expect(page.getByText("grace@example.com").first()).toBeVisible();

  const createForm = page.locator("form").filter({
    has: page.getByRole("button", { name: "Create account", exact: true }),
  });
  const accounts = [
    { email: "new-customer@example.com", role: "CUSTOMER" },
    { email: "new-agent@example.com", role: "AGENT" },
    { email: "new-admin@example.com", role: "ADMIN" },
  ];
  for (const account of accounts) {
    await createForm.getByLabel("First name").fill("New");
    await createForm.getByLabel("Email").fill(account.email);
    await createForm.getByLabel("Role", { exact: true }).selectOption(account.role);
    await createForm
      .getByLabel("Password", { exact: true })
      .fill("ExamplePassword123!");
    await createForm
      .getByRole("button", { name: "Create account", exact: true })
      .click();
    await expect(
      page.getByText(
        `${account.role} account created for ${account.email}.`,
      ),
    ).toBeVisible();
  }
  expect(createdRoles).toEqual(["CUSTOMER", "AGENT", "ADMIN"]);

  await page
    .getByRole("button", { name: "View details for Grace Hopper" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Account details" }),
  ).toBeVisible();

  await page.getByLabel("New role").selectOption("CUSTOMER");
  await page.getByRole("button", { name: "Review role change" }).click();
  await page.getByRole("button", { name: "Confirm role change" }).click();
  await expect(page.getByText("Role updated successfully.")).toBeVisible();

  await page.getByRole("button", { name: "Deactivate account" }).click();
  await page.getByRole("button", { name: "Confirm deactivation" }).click();
  await expect(page.getByText("Account deactivated.")).toBeVisible();

  await page.goto("/admin/audit-logs");
  await expect(
    page.getByRole("heading", { name: "Audit logs" }),
  ).toBeVisible();
  for (const action of [
    "USER_CREATED",
    "ADMIN_CREATED",
    "USER_ROLE_CHANGED",
    "USER_DEACTIVATED",
  ]) {
    await expect(page.getByText(action, { exact: true }).first()).toBeVisible();
  }
});
