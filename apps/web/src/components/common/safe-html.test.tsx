import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SafeHtml } from "@/components/common/safe-html";

describe("SafeHtml", () => {
  it("removes dangerous markup and unsafe links", () => {
    const html = [
      "<p>Hello <strong>reader</strong></p>",
      "<script>window.__unsafe = true</script>",
      '<a href="javascript:alert(1)">Unsafe link</a>',
      '<a href="https://example.com">Safe link</a>',
    ].join("");

    const { container } = render(<SafeHtml html={html} />);

    expect(container.querySelector("script")).toBeNull();
    expect(container.textContent).not.toContain("window.__unsafe");
    expect(container.querySelector('a[href^="javascript"]')).toBeNull();
    expect(container.querySelector("strong")).toHaveTextContent("reader");
    expect(container.querySelector('a[href="https://example.com"]')).toHaveAttribute(
      "rel",
      "noopener noreferrer",
    );
  });
});
