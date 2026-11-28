import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { FaqAccordion } from "@/features/faqs/faq-accordion";
import type { FaqItem } from "@/types/api";

const faq: FaqItem = {
  id: "faq-1",
  question: "How do I reset my password?",
  answer: "<p>Use the reset link sent to your email.</p>",
  category: { id: "cat-1", name: "Account", slug: "account" },
  display_order: 1,
  is_published: true,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
};

describe("FaqAccordion", () => {
  it("exposes and toggles the expanded state accessibly", async () => {
    const user = userEvent.setup();
    render(<FaqAccordion faq={faq} />);

    const trigger = screen.getByRole("button", {
      name: "How do I reset my password?",
    });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText(/Use the reset link/)).not.toBeInTheDocument();

    await user.click(trigger);

    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText(/Use the reset link/)).toBeInTheDocument();
  });
});
