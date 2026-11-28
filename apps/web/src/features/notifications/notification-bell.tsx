import { useQuery } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import { Link } from "react-router-dom";

import { notificationsApi } from "@/features/notifications/api";
import {
  notificationKeys,
  type NotificationRole,
} from "@/features/notifications/query-keys";

interface NotificationBellProps {
  role: NotificationRole;
  to: string;
  label: string;
}

export function NotificationBell({ role, to, label }: NotificationBellProps) {
  const unreadQuery = useQuery({
    queryKey: notificationKeys.unreadCount(role),
    queryFn: async () => {
      const response = await notificationsApi.list({
        isRead: false,
        page: 1,
        pageSize: 1,
      });
      return response.pagination?.total_items ?? 0;
    },
  });

  const unreadCount = Math.max(0, unreadQuery.data ?? 0);
  const badgeLabel = unreadCount > 9 ? "9+" : String(unreadCount);

  return (
    <Link
      to={to}
      aria-label={`${label}, ${unreadCount} unread ${
        unreadCount === 1 ? "notification" : "notifications"
      }`}
      className="relative inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Bell className="h-5 w-5" aria-hidden="true" />
      {unreadCount > 0 ? (
        <span
          aria-hidden="true"
          className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-coral px-1 text-[10px] font-semibold text-white min-w-[1rem]"
        >
          {badgeLabel}
        </span>
      ) : null}
    </Link>
  );
}
