import type { QueryClient } from "@tanstack/react-query";

export type NotificationRole = "customer" | "agent";

export const notificationKeys = {
  all: ["notifications"] as const,
  unreadCount: (role: NotificationRole) =>
    ["notifications", "unread-count", role] as const,
  role: (role: NotificationRole) => ["notifications", role] as const,
  list: (role: NotificationRole, filters: Record<string, unknown>) =>
    ["notifications", role, filters] as const,
};

export async function invalidateNotificationQueries(
  queryClient: QueryClient,
): Promise<void> {
  await queryClient.invalidateQueries({ queryKey: notificationKeys.all });
}
