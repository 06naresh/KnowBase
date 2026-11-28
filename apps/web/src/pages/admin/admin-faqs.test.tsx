import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AdminFaqsPage } from "@/pages/admin/AdminFaqsPage";
import {
  adminUser,
  installAuthenticatedFetchMock,
  mockFetchResponse,
} from "@/test/fetch";
import { renderWithAuth } from "@/test/render";

const publishedId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const draftId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

function faq(id: string, question: string, order: number, published: boolean) {
  return {
    id,
    question,
    answer: `Answer for ${question}`,
    category: null,
    display_order: order,
    is_published: published,
    created_at: "2026-11-19T00:00:00Z",
    updated_at: "2026-11-21T00:00:00Z",
  };
}

describe("admin FAQ management", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("publishes, unpublishes, and reorders FAQs with confirmation", async () => {
    const user = userEvent.setup();
    const fetchMock = installAuthenticatedFetchMock(
      (url, init) => {
        if (url.includes("/faqs/categories")) {
          return mockFetchResponse({ data: [], message: "Categories loaded" });
        }
        if (url.includes("/faqs/") && init?.method === "PATCH") {
          return mockFetchResponse({
            data: faq(publishedId, "Published question", 1, true),
            message: "FAQ updated",
          });
        }
        if (url.includes("/faqs?")) {
          return mockFetchResponse({
            data: [
              faq(publishedId, "Published question", 1, true),
              faq(draftId, "Draft question", 2, false),
            ],
            pagination: { page: 1, page_size: 100, total_items: 2, total_pages: 1 },
          });
        }
        return mockFetchResponse({ data: [] });
      },
      adminUser,
    );

    renderWithAuth(<AdminFaqsPage />, "/admin/faqs");

    expect(
      await screen.findByRole("heading", { name: "FAQ management" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/published faqs only/i)).toBeInTheDocument();
    expect(
      screen.getByText(/does not add an undocumented administrative list endpoint/i),
    ).toBeInTheDocument();

    await user.click(await screen.findByRole("button", { name: "Unpublish" }));
    const unpublishDialog = await screen.findByRole("dialog");
    await user.click(
      within(unpublishDialog).getByRole("button", { name: "Unpublish FAQ" }),
    );

    await waitFor(() => {
      const call = fetchMock.mock.calls.find(
        ([url, init]) =>
          String(url).includes(`/faqs/${publishedId}`) && init?.method === "PATCH",
      );
      expect(call).toBeDefined();
      expect(JSON.parse(String(call?.[1]?.body))).toEqual({ is_published: false });
    });

    await user.click(screen.getByRole("button", { name: "Publish" }));
    const publishDialog = await screen.findByRole("dialog");
    await user.click(
      within(publishDialog).getByRole("button", { name: "Publish FAQ" }),
    );

    await waitFor(() => {
      const call = fetchMock.mock.calls.find(
        ([url, init]) =>
          String(url).includes(`/faqs/${draftId}`) &&
          init?.method === "PATCH" &&
          String(init.body).includes('"is_published":true'),
      );
      expect(call).toBeDefined();
    });

    const faqList = screen.getByRole("region", { name: "FAQ list" });
    const moveUpButtons = within(faqList).getAllByRole("button", {
      name: "Move up",
    });
    await user.click(moveUpButtons[1]);
    const orderDialog = await screen.findByRole("dialog");
    await user.click(
      within(orderDialog).getByRole("button", { name: "Move up" }),
    );

    await waitFor(() => {
      const call = fetchMock.mock.calls.find(
        ([url, init]) =>
          String(url).includes(`/faqs/${draftId}`) &&
          init?.method === "PATCH" &&
          String(init.body).includes('"display_order":1'),
      );
      expect(call).toBeDefined();
    });
  });
});
