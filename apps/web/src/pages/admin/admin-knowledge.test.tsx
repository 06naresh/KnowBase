import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AdminKnowledgePage } from "@/pages/admin/AdminKnowledgePage";
import {
  adminUser,
  installAuthenticatedFetchMock,
  mockFetchResponse,
} from "@/test/fetch";
import { renderWithAuth } from "@/test/render";

const publishedId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const draftId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

function article(id: string, title: string, slug: string, status: string) {
  return {
    id,
    title,
    slug,
    summary: `Summary for ${title}`,
    status,
    is_featured: false,
    view_count: 12,
    published_at: status === "PUBLISHED" ? "2026-11-20T00:00:00Z" : null,
    created_at: "2026-11-19T00:00:00Z",
    updated_at: "2026-11-21T00:00:00Z",
    category: null,
    tags: [],
  };
}

describe("admin knowledge management", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("publishes and unpublishes articles through status updates", async () => {
    const user = userEvent.setup();
    const fetchMock = installAuthenticatedFetchMock(
      (url, init) => {
        if (url.includes("/knowledge/categories")) {
          return mockFetchResponse({ data: [], message: "Categories loaded" });
        }
        if (url.includes("/knowledge/tags")) {
          return mockFetchResponse({ data: [], message: "Tags loaded" });
        }
        if (url.includes("/knowledge/articles/") && init?.method === "PATCH") {
          return mockFetchResponse({
            data: article(publishedId, "Published Guide", "published-guide", "PUBLISHED"),
            message: "Article updated",
          });
        }
        if (url.includes("/knowledge/articles/")) {
          return mockFetchResponse({
            data: {
              ...article(publishedId, "Published Guide", "published-guide", "PUBLISHED"),
              content: "<p>Full article content</p>",
              author: {
                id: adminUser.id,
                first_name: "Ada",
                last_name: "Administrator",
              },
              related_articles: [],
            },
            message: "Article loaded",
          });
        }
        if (url.includes("/knowledge/articles?")) {
          return mockFetchResponse({
            data: [
              article(publishedId, "Published Guide", "published-guide", "PUBLISHED"),
              article(draftId, "Draft Notes", "draft-notes", "DRAFT"),
            ],
            pagination: { page: 1, page_size: 100, total_items: 2, total_pages: 1 },
          });
        }
        return mockFetchResponse({ data: [] });
      },
      adminUser,
    );

    renderWithAuth(<AdminKnowledgePage />, "/admin/knowledge");

    expect(
      await screen.findByRole("heading", { name: "Knowledge management" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/published articles only/i)).toBeInTheDocument();
    expect(
      screen.getByText(/does not add an undocumented administrative list endpoint/i),
    ).toBeInTheDocument();

    await user.click(await screen.findByRole("button", { name: "Unpublish" }));

    const dialog = await screen.findByRole("dialog");
    await user.click(
      within(dialog).getByRole("button", { name: "Unpublish article" }),
    );

    await waitFor(() => {
      const call = fetchMock.mock.calls.find(
        ([url, init]) =>
          String(url).includes(`/knowledge/articles/${publishedId}`) &&
          init?.method === "PATCH",
      );
      expect(call).toBeDefined();
      expect(JSON.parse(String(call?.[1]?.body))).toEqual({ status: "DRAFT" });
    });

    await user.click(screen.getByRole("button", { name: "Publish" }));

    await waitFor(() => {
      const calls = fetchMock.mock.calls.filter(
        ([url, init]) =>
          String(url).includes(`/knowledge/articles/${draftId}`) &&
          init?.method === "PATCH",
      );
      expect(calls.length).toBeGreaterThan(0);
      const latest = calls[calls.length - 1];
      expect(JSON.parse(String(latest[1]?.body))).toEqual({ status: "PUBLISHED" });
    });
  });
});
