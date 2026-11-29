import { expect, test, type Page, type Route } from "@playwright/test";

test.describe.configure({ mode: "serial" });

const admin = {
  id: "33333333-3333-4333-8333-333333333333",
  first_name: "Ada",
  last_name: "Administrator",
  email: "admin@example.com",
  role: "ADMIN",
};

const categoryId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const category = {
  id: categoryId,
  name: "Accounts",
  description: "Account help",
  is_active: true,
  created_at: "2026-11-01T10:00:00Z",
  updated_at: "2026-11-01T10:00:00Z",
};

interface Article {
  id: string;
  title: string;
  slug: string;
  summary: string;
  status: string;
  is_featured: boolean;
  view_count: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  category: typeof category | null;
  tags: unknown[];
}

interface Faq {
  id: string;
  question: string;
  answer: string;
  category: typeof category | null;
  display_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

const pagination = {
  page: 1,
  page_size: 100,
  total_items: 0,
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

async function mockContentApis(
  page: Page,
  articles: Article[],
  faqs: Faq[],
  articlePosts: Array<Record<string, unknown>>,
  faqPosts: Array<Record<string, unknown>>,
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

  await page.route(/\/api\/v1\/knowledge\/categories(\?|$)/, (route) =>
    jsonResponse(route, { data: [category], message: "Categories loaded" }),
  );

  await page.route(/\/api\/v1\/knowledge\/tags(\?|$)/, (route) =>
    jsonResponse(route, { data: [], message: "Tags loaded" }),
  );

  await page.route("**/api/v1/knowledge/articles**", async (route) => {
    if (route.request().method() === "POST") {
      const input = route.request().postDataJSON() as Record<string, unknown>;
      articlePosts.push(input);
      const article: Article = {
        id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
        title: String(input.title),
        slug: "resetting-your-password",
        summary: String(input.summary ?? ""),
        status: String(input.status),
        is_featured: Boolean(input.is_featured),
        view_count: 0,
        published_at: null,
        created_at: "2026-11-22T10:00:00Z",
        updated_at: "2026-11-22T10:00:00Z",
        category,
        tags: [],
      };
      articles.push(article);
      await jsonResponse(
        route,
        { data: article, message: "Article created successfully" },
        201,
      );
      return;
    }
    await jsonResponse(route, {
      data: articles,
      pagination: { ...pagination, total_items: articles.length },
    });
  });

  await page.route(/\/api\/v1\/faqs\/categories(\?|$)/, (route) =>
    jsonResponse(route, { data: [category], message: "Categories loaded" }),
  );

  await page.route(/\/api\/v1\/faqs(\?|$)/, async (route) => {
    if (route.request().method() === "POST") {
      const input = route.request().postDataJSON() as Record<string, unknown>;
      faqPosts.push(input);
      const faq: Faq = {
        id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
        question: String(input.question),
        answer: String(input.answer),
        category,
        display_order: Number(input.display_order),
        is_published: Boolean(input.is_published),
        created_at: "2026-11-22T10:00:00Z",
        updated_at: "2026-11-22T10:00:00Z",
      };
      faqs.push(faq);
      await jsonResponse(
        route,
        { data: faq, message: "FAQ created successfully" },
        201,
      );
      return;
    }
    await jsonResponse(route, {
      data: faqs,
      pagination: { ...pagination, total_items: faqs.length },
    });
  });
}

test("admin can create and publish a knowledge article", async ({ page }) => {
  const articles: Article[] = [];
  const articlePosts: Array<Record<string, unknown>> = [];
  await mockContentApis(page, articles, [], articlePosts, []);

  await page.goto("/admin/knowledge");
  await expect(
    page.getByRole("heading", { name: "Knowledge management" }),
  ).toBeVisible();

  await page.getByLabel("Title").fill("Resetting your password");
  await page.getByLabel("Summary").fill("A short guide for password resets.");
  await page.getByLabel("Content").fill("<p>Use the reset link.</p>");
  await page.getByLabel("Category", { exact: true }).selectOption(categoryId);
  await page.getByLabel("Status").selectOption("PUBLISHED");
  await page.getByLabel("Feature this article").check();
  await page.getByRole("button", { name: "Create article", exact: true }).click();

  await expect(page.getByText("Article created.")).toBeVisible();
  await expect(
    page
      .getByRole("region", { name: "Published articles" })
      .getByRole("heading", { name: "Resetting your password" }),
  ).toBeVisible();

  expect(articlePosts).toHaveLength(1);
  expect(articlePosts[0]).toMatchObject({
    title: "Resetting your password",
    category_id: categoryId,
    status: "PUBLISHED",
    is_featured: true,
  });
});

test("admin can create a published FAQ", async ({ page }) => {
  const faqs: Faq[] = [];
  const faqPosts: Array<Record<string, unknown>> = [];
  await mockContentApis(page, [], faqs, [], faqPosts);

  await page.goto("/admin/faqs");
  await expect(
    page.getByRole("heading", { name: "FAQ management" }),
  ).toBeVisible();

  await page.getByLabel("Question").fill("How do I reset my password?");
  await page.getByLabel("Answer").fill("Use the reset link on the sign-in page.");
  await page.getByLabel("Category", { exact: true }).selectOption(categoryId);
  await page.getByLabel("Display order").fill("1");
  await page.getByLabel("Publish this FAQ immediately").check();
  await page.getByRole("button", { name: "Create FAQ", exact: true }).click();

  await expect(page.getByText("FAQ created.")).toBeVisible();
  await expect(
    page
      .getByRole("region", { name: "FAQ list" })
      .getByRole("heading", { name: "How do I reset my password?" }),
  ).toBeVisible();

  expect(faqPosts).toHaveLength(1);
  expect(faqPosts[0]).toMatchObject({
    question: "How do I reset my password?",
    category_id: categoryId,
    display_order: 1,
    is_published: true,
  });
});
