import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Route, Routes } from "react-router-dom";

import { FaqPage } from "@/pages/FaqPage";
import { installFetchMock, mockFetchResponse } from "@/test/fetch";
import { renderWithRouter } from "@/test/render";

const faq = {
  id: "faq-1",
  question: "How do I reset my password?",
  answer: "<p>Use the reset link sent to your email.</p>",
  category: { id: "cat-1", name: "Account", slug: "account" },
  display_order: 1,
  is_published: true,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
};

describe("FAQ browsing", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("lists FAQs, forwards filters, and supports pagination", async () => {
    const user = userEvent.setup();
    const fetchMock = installFetchMock((url) => {
      if (url.includes("/faqs/categories")) {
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
          message: "FAQ categories retrieved successfully",
        });
      }
      if (url.includes("/faqs?")) {
        return mockFetchResponse({
          data: [faq],
          pagination: {
            page: 1,
            page_size: 20,
            total_items: 21,
            total_pages: 2,
          },
        });
      }
      return mockFetchResponse({ data: [] });
    });

    renderWithRouter(
      <Routes>
        <Route path="/faqs" element={<FaqPage />} />
      </Routes>,
      "/faqs?category_id=cat-1",
    );

    expect(
      await screen.findByRole("heading", { name: "Frequently asked questions" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("button", {
        name: "How do I reset my password?",
      }),
    ).toBeInTheDocument();

    const listCall = fetchMock.mock.calls.find(([url]) =>
      String(url).includes("/faqs?"),
    );
    expect(listCall).toBeDefined();
    expect(new URL(String(listCall?.[0])).searchParams.get("category_id")).toBe(
      "cat-1",
    );

    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
  });
});
