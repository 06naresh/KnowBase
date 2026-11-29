import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { PasswordInput } from "@/components/ui/password-input";

describe("PasswordInput", () => {
  it("shows and hides the password through an accessible button", async () => {
    const user = userEvent.setup();
    render(<PasswordInput id="test-password" aria-label="Password" />);
    const input = screen.getByLabelText("Password");

    expect(input).toHaveAttribute("type", "password");

    await user.click(screen.getByRole("button", { name: "Show password" }));

    expect(input).toHaveAttribute("type", "text");
    expect(screen.getByRole("button", { name: "Hide password" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await user.click(screen.getByRole("button", { name: "Hide password" }));

    expect(input).toHaveAttribute("type", "password");
    expect(screen.getByRole("button", { name: "Show password" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("does not reveal a disabled password field", async () => {
    const user = userEvent.setup();
    render(<PasswordInput aria-label="Password" disabled />);

    expect(screen.getByRole("button", { name: "Show password" })).toBeDisabled();
    await user.click(screen.getByLabelText("Password"));
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
  });
});
