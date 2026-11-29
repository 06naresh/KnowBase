import { expect, test, type Page, type Route } from "@playwright/test";

test.describe.configure({ mode: "serial" });

const categoryId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const articleSlug = "resetting-your-password";

const pagination = {
  page: 1,
  page_size: 12,
  total_items: 1,
  total_pages: 1,
};

const category = {
  id: categoryId,
  name: "Account",
  slug: "account",
  description: "Account help",
  is_active: true,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
};

const article = {
  id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  title: "Resetting your password",
  slug: articleSlug,
  summary: "Steps to reset a KnowBase account password.",
  status: "PUBLISHED",
  is_featured: true,
  view_count: 12,
  published_at: "2026-01-01T00:00:00Z",
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
  category,
  tags: [],
};

const articleDetail = {
  ...article,
  content: "<p>Open the reset link.</p>",
  author: { id: "user-1", first_name: "Jamie", last_name: "Lee" },
  related_articles: [],
};

const faq = {
  id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
  question: "How do I reset my password?",
  answer: "<p>Use the reset link sent to your email.</p>",
  category,
  display_order: 1,
  is_published: true,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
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

async function mockAnonymousSession(page: Page): Promise<void> {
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
}

async function mockContentApis(page: Page): Promise<void> {
  await page.route("**/api/v1/knowledge/**", async (route) => {
    const url = route.request().url();
    if (url.includes("/categories")) {
      await jsonResponse(route, {
        data: [category],
        message: "Categories retrieved successfully",
      });
      return;
    }
    if (/\/articles\/[^/?]+/.test(url)) {
      await jsonResponse(route, {
        data: articleDetail,
        message: "Article retrieved successfully",
      });
      return;
    }
    await jsonResponse(route, { data: [article], pagination });
  });

  await page.route("**/api/v1/faqs**", async (route) => {
    const url = route.request().url();
    if (url.includes("/categories")) {
      await jsonResponse(route, {
        data: [category],
        message: "FAQ categories retrieved successfully",
      });
      return;
    }
    await jsonResponse(route, {
      data: [faq],
      pagination: { ...pagination, page_size: 20, total_pages: 2 },
    });
  });
}

test("visitor can browse, filter, and read public knowledge articles", async ({
  page,
}) => {
  await mockAnonymousSession(page);
  await mockContentApis(page);

  await page.goto("/knowledge");
  await expect(
    page.getByRole("heading", { name: "Knowledge base" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Resetting your password" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Account" }).click();
  await expect(page).toHaveURL(/category_id=aaaaaaaa/);

  await page
    .getByRole("textbox", { name: "Search knowledge articles" })
    .fill("password");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page).toHaveURL(/search=password/);

  await page.getByRole("link", { name: "Resetting your password" }).click();
  await expect(page).toHaveURL(new RegExp(`/knowledge/${articleSlug}$`));
  await expect(
    page.getByRole("heading", { name: "Resetting your password" }),
  ).toBeVisible();
  await expect(page.getByText("Open the reset link.")).toBeVisible();
});

test("visitor can browse, filter, paginate, and expand public FAQs", async ({
  page,
}) => {
  await mockAnonymousSession(page);
  await mockContentApis(page);

  await page.goto("/faqs");
  await expect(
    page.getByRole("heading", { name: "Frequently asked questions" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Account" }).click();
  await expect(page).toHaveURL(/category_id=aaaaaaaa/);

  const question = page.getByRole("button", {
    name: "How do I reset my password?",
  });
  await expect(question).toHaveAttribute("aria-expanded", "false");
  await question.click();
  await expect(question).toHaveAttribute("aria-expanded", "true");
  await expect(
    page.getByText("Use the reset link sent to your email."),
  ).toBeVisible();

  await page.getByRole("button", { name: "Next" }).click();
  await expect(page).toHaveURL(/page=2/);
});

test("theme selection survives a full reload", async ({ page }) => {
  await mockAnonymousSession(page);
  await mockContentApis(page);

  await page.goto("/");
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);

  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(
    page.getByRole("button", { name: "Switch to light theme" }),
  ).toBeVisible();
});

test.describe("small-screen navigation", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("visitor can open the mobile menu and navigate to public content", async ({
    page,
  }) => {
    await mockAnonymousSession(page);
    await mockContentApis(page);

    await page.goto("/");
    const menu = page.getByText("Menu", { exact: true });
    await expect(menu).toBeVisible();
    await menu.click();

    const mobileNavigation = page.getByRole("navigation", {
      name: "Mobile navigation",
    });
    await expect(mobileNavigation).toBeVisible();
    await mobileNavigation.getByRole("link", { name: "Knowledge base" }).click();

    await expect(page).toHaveURL(/\/knowledge$/);
    await expect(
      page.getByRole("heading", { name: "Knowledge base" }),
    ).toBeVisible();
  });
});
