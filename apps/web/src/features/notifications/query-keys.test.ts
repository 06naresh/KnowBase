import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

import {
  invalidateNotificationQueries,
  notificationKeys,
} from "@/features/notifications/query-keys";

describe("notification query keys", () => {
  it("uses one root key so ticket and account mutations invalidate every notification view", async () => {
    const queryClient = new QueryClient();
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");

    expect(notificationKeys.all).toEqual(["notifications"]);
    expect(notificationKeys.unreadCount("customer")[0]).toBe("notifications");
    expect(notificationKeys.list("agent", { filter: "unread" })[0]).toBe(
      "notifications",
    );

    await invalidateNotificationQueries(queryClient);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["notifications"] });
  });
});
