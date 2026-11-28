import { screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Route, Routes } from "react-router-dom";

import { ArticlePage } from "@/pages/ArticlePage";
import { KnowledgePage } from "@/pages/KnowledgePage";
import { installFetchMock, mockFetchResponse } from "@/test/fetch";
import { renderWithRouter } from "@/test/render";

const article = {
  id: "article-1",
  title: "Resetting your password",
  slug: "resetting-your-password",
  summary: "Steps to reset a KnowBase account password.",
  status: "PUBLISHED",
  is_featured: true,
  view_count: 12,
  published_at: "2026-01-01T00:00:00Z",
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
  category: { id: "cat-1", name: "Account", slug: "account" },
  tags: [],
};

describe("knowledge browsing", () => {
  beforeEach(() => {
    installFetchMock((url) => {
      if (url.includes("/knowledge/categories")) {
        return mockFetchResponse({
          data: [
            {
              id: "cat-1",
              name: "Account",
              slug: "account",
              description: "Account help",
              is_active: true,
              created_at: "2026-01-01T00:00:00Z",
              updated_at: "2026-01-01T00:00:00Z",
            },
          ],
          message: "Categories retrieved successfully",
        });
      }
      if (url.includes("/knowledge/articles/")) {
        return mockFetchResponse({
          data: {
            ...article,
            content: "<p>Open the reset link.</p><script>alert(1)</script>",
            author: { id: "user-1", first_name: "Jamie", last_name: "Lee" },
            related_articles: [],
          },
          message: "Article retrieved successfully",
        });
      }
      if (url.includes("/knowledge/articles")) {
        return mockFetchResponse({
          data: [article],
          pagination: {
            page: 1,
            page_size: 12,
            total_items: 1,
            total_pages: 1,
          },
        });
      }
      return mockFetchResponse({ data: [] });
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("lists published articles and forwards the search filter to the API", async () => {
    const fetchMock = installFetchMock((url) => {
      if (url.includes("/knowledge/categories")) {
        return mockFetchResponse({
          data: [
            {
              id: "cat-1",
              name: "Account",
              slug: "account",
              description: "Account help",
              is_active: true,
              created_at: "2026-01-01T00:00:00Z",
              updated_at: "2026-01-01T00:00:00Z",
            },
          ],
          message: "Categories retrieved successfully",
        });
      }
      if (url.includes("/knowledge/articles")) {
        return mockFetchResponse({
          data: [article],
          pagination: {
            page: 1,
            page_size: 12,
            total_items: 1,
            total_pages: 1,
          },
        });
      }
      return mockFetchResponse({ data: [] });
    });

    renderWithRouter(
      <Routes>
        <Route path="/knowledge" element={<KnowledgePage />} />
      </Routes>,
      "/knowledge?search=password",
    );

    expect(await screen.findByText("Resetting your password")).toBeInTheDocument();
    expect(
      await screen.findByRole("button", { name: "Account" }),
    ).toBeInTheDocument();

    const listCall = fetchMock.mock.calls.find(([url]) =>
      String(url).includes("/knowledge/articles?"),
    );
    expect(listCall).toBeDefined();
    expect(new URL(String(listCall?.[0])).searchParams.get("search")).toBe(
      "password",
    );
  });

  it("renders sanitized article details", async () => {
    renderWithRouter(
      <Routes>
        <Route path="/knowledge/:slug" element={<ArticlePage />} />
      </Routes>,
      "/knowledge/resetting-your-password",
    );

    expect(
      await screen.findByRole("heading", { name: "Resetting your password" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Open the reset link.")).toBeInTheDocument();
    expect(document.querySelector("script")).toBeNull();
  });
});
