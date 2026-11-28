import { apiClient } from "@/services/api-client";
import type {
  MarkAllReadResponse,
  NotificationDeleteResponse,
  NotificationListResponse,
  NotificationResponse,
} from "@/types/api";

export interface NotificationQuery {
  page?: number;
  pageSize?: number;
  isRead?: boolean;
}

function buildNotificationQuery(query: NotificationQuery): string {
  const params = new URLSearchParams();
  params.set("page", String(query.page ?? 1));
  params.set("page_size", String(query.pageSize ?? 10));
  if (query.isRead !== undefined) {
    params.set("is_read", String(query.isRead));
  }
  return `?${params.toString()}`;
}

export const notificationsApi = {
  list(query: NotificationQuery = {}): Promise<NotificationListResponse> {
    return apiClient.request<NotificationListResponse>(
      `/notifications${buildNotificationQuery(query)}`,
      {},
      { authenticated: true },
    );
  },

  markRead(notificationId: string): Promise<NotificationResponse> {
    return apiClient.request<NotificationResponse>(
      `/notifications/${notificationId}/read`,
      { method: "PATCH" },
      { authenticated: true },
    );
  },

  markAllRead(): Promise<MarkAllReadResponse> {
    return apiClient.request<MarkAllReadResponse>("/notifications/read-all", {
      method: "PATCH",
    }, { authenticated: true });
  },

  remove(notificationId: string): Promise<NotificationDeleteResponse> {
    return apiClient.request<NotificationDeleteResponse>(
      `/notifications/${notificationId}`,
      { method: "DELETE" },
      { authenticated: true },
    );
  },
};
