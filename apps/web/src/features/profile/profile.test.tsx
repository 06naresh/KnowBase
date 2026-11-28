import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Route, Routes } from "react-router-dom";

import { ProfilePage } from "@/pages/customer/ProfilePage";
import {
  customerUser,
  installAuthenticatedFetchMock,
  mockFetchResponse,
} from "@/test/fetch";
import { renderWithAuth } from "@/test/render";

const profile = {
  ...customerUser,
  is_active: true,
  created_at: "2026-11-01T10:00:00Z",
  is_verified: true,
  updated_at: "2026-11-20T10:00:00Z",
  last_login_at: "2026-11-21T10:00:00Z",
  deleted_at: null,
  phone: null,
  avatar_url: null,
  timezone: null,
};

describe("customer profile", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("updates only approved profile fields", async () => {
    const user = userEvent.setup();
    let patchBody: Record<string, unknown> | null = null;
    installAuthenticatedFetchMock((url, init) => {
      if (url.includes("/users/me") && init.method === "PATCH") {
        patchBody = JSON.parse(String(init.body)) as Record<string, unknown>;
        return mockFetchResponse({
          data: {
            ...profile,
            first_name: "Augusta",
            phone: "+44 20 7946 0958",
          },
          message: "Profile updated successfully",
        });
      }
      if (url.includes("/users/me")) {
        return mockFetchResponse({ data: profile, message: "Profile retrieved" });
      }
      return mockFetchResponse({ data: [] });
    });

    await act(async () => {
      renderWithAuth(
        <Routes>
          <Route path="/customer/profile" element={<ProfilePage />} />
        </Routes>,
        "/customer/profile",
      );
    });

    const firstNameInput = await screen.findByLabelText("First name");
    await user.clear(firstNameInput);
    await user.type(firstNameInput, "Augusta");
    await user.type(
      screen.getByLabelText("Phone number"),
      "+44 20 7946 0958",
    );
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(patchBody).not.toBeNull();
    });
    expect(patchBody).toEqual({
      first_name: "Augusta",
      last_name: "Lovelace",
      phone: "+44 20 7946 0958",
      avatar_url: null,
      timezone: null,
    });
    expect(patchBody).not.toHaveProperty("role");
    expect(patchBody).not.toHaveProperty("email");
    expect(patchBody).not.toHaveProperty("is_active");
    expect(
      await screen.findByText("Your profile was updated."),
    ).toBeInTheDocument();
  });
});
