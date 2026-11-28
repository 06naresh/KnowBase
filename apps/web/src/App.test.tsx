import { render, screen } from "@testing-library/react";

import App from "@/App";

describe("application shell", () => {
  it("renders the KnowBase landing shell", () => {
    render(<App />);

    expect(screen.getByRole("heading", { name: "Welcome to KnowBase" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Get started" })).toBeInTheDocument();
  });
});
