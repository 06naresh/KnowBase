import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCheck, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { Pagination } from "@/components/common/pagination";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { notificationsApi } from "@/features/notifications/api";
import {
  notificationKeys,
  invalidateNotificationQueries,
} from "@/features/notifications/query-keys";
import { formatDate } from "@/lib/format";
import { getApiErrorMessage } from "@/services/api-client";

export function AgentNotificationsPage() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [actionError, setActionError] = useState("");
  const filter = searchParams.get("is_read") ?? "all";
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const isRead = filter === "all" ? undefined : filter === "read";

  const notificationsQuery = useQuery({
    queryKey: notificationKeys.list("agent", { filter, page }),
    queryFn: () => notificationsApi.list({ page, pageSize: 10, isRead }),
  });

  const invalidateNotifications = async () => {
    await invalidateNotificationQueries(queryClient);
  };

  const markReadMutation = useMutation({
    mutationFn: (notificationId: string) =>
      notificationsApi.markRead(notificationId),
    onSuccess: invalidateNotifications,
  });

  const markAllMutation = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: invalidateNotifications,
  });

  const deleteMutation = useMutation({
    mutationFn: (notificationId: string) => notificationsApi.remove(notificationId),
    onSuccess: invalidateNotifications,
  });

  const updateFilter = (value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value === "all") {
      next.delete("is_read");
    } else {
      next.set("is_read", value);
    }
    next.delete("page");
    setSearchParams(next);
  };

  const changePage = (nextPage: number) => {
    const next = new URLSearchParams(searchParams);
    next.set("page", String(nextPage));
    setSearchParams(next);
  };

  const handleAction = async (
    action: () => Promise<unknown>,
    fallback: string,
  ) => {
    setActionError("");
    try {
      await action();
    } catch (error) {
      setActionError(getApiErrorMessage(error, fallback));
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-coral">
            Support updates
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Agent notifications
          </h1>
          <p className="mt-3 text-muted-foreground">
            Stay up to date with activity on tickets in your queues.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          disabled={markAllMutation.isPending}
          onClick={() =>
            void handleAction(
              () => markAllMutation.mutateAsync(),
              "Notifications could not be marked as read.",
            )
          }
        >
          <CheckCheck className="h-4 w-4" aria-hidden="true" />
          Mark all as read
        </Button>
      </header>

      <div className="max-w-xs space-y-2">
        <Label htmlFor="agent-notification-filter">Show</Label>
        <Select
          id="agent-notification-filter"
          value={filter}
          onChange={(event) => updateFilter(event.target.value)}
        >
          <option value="all">All notifications</option>
          <option value="unread">Unread</option>
          <option value="read">Read</option>
        </Select>
      </div>

      {actionError ? <ErrorState message={actionError} /> : null}

      <section aria-label="Agent notifications" aria-busy={notificationsQuery.isPending}>
        {notificationsQuery.isPending ? (
          <LoadingState label="Loading notifications" />
        ) : notificationsQuery.isError ? (
          <ErrorState
            message="Notifications could not be loaded."
            onRetry={() => void notificationsQuery.refetch()}
          />
        ) : notificationsQuery.data.data.length === 0 ? (
          <EmptyState
            title="No notifications"
            description="You are all caught up. New updates will appear here."
          />
        ) : (
          <>
            <ul className="space-y-3">
              {notificationsQuery.data.data.map((notification) => (
                <li key={notification.id}>
                  <Card className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-semibold">{notification.title}</h2>
                          {notification.is_read ? (
                            <Badge variant="outline">Read</Badge>
                          ) : (
                            <Badge variant="secondary">Unread</Badge>
                          )}
                        </div>
                        <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
                          {notification.message}
                        </p>
                        <p className="mt-2 text-xs text-muted-foreground">
                          {formatDate(notification.created_at)}
                        </p>
                        {notification.related_ticket_id ? (
                          <Link
                            to={`/agent/tickets/${notification.related_ticket_id}`}
                            className="mt-3 inline-block text-sm font-medium text-primary hover:underline"
                          >
                            View ticket
                          </Link>
                        ) : null}
                      </div>
                      <div className="flex gap-2">
                        {!notification.is_read ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={markReadMutation.isPending}
                            onClick={() =>
                              void handleAction(
                                () =>
                                  markReadMutation.mutateAsync(notification.id),
                                "Notification could not be marked as read.",
                              )
                            }
                          >
                            Mark read
                          </Button>
                        ) : null}
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={deleteMutation.isPending}
                          onClick={() =>
                            void handleAction(
                              () => deleteMutation.mutateAsync(notification.id),
                              "Notification could not be deleted.",
                            )
                          }
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                          Delete
                        </Button>
                      </div>
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
            <Pagination
              page={page}
              totalPages={notificationsQuery.data.pagination.total_pages}
              onPageChange={changePage}
            />
          </>
        )}
      </section>
    </div>
  );
}
