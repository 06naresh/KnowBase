import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RotateCcw } from "lucide-react";
import { Link, useParams } from "react-router-dom";

import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AttachmentList } from "@/features/attachments/attachment-list";
import { AttachmentUploader } from "@/features/attachments/attachment-uploader";
import { invalidateNotificationQueries } from "@/features/notifications/query-keys";
import { ticketsApi } from "@/features/tickets/api";
import { PublicReplyEditor } from "@/features/tickets/public-reply-editor";
import {
  TicketPriorityBadge,
  TicketStatusBadge,
} from "@/features/tickets/ticket-badges";
import { TicketConversation } from "@/features/tickets/ticket-conversation";
import { formatDate } from "@/lib/format";
import { getApiErrorMessage } from "@/services/api-client";

export function TicketDetailPage() {
  const { ticketId = "" } = useParams();
  const queryClient = useQueryClient();

  const ticketQuery = useQuery({
    queryKey: ["customer", "ticket", ticketId],
    queryFn: () => ticketsApi.get(ticketId),
    enabled: ticketId.length > 0,
  });

  const reopenMutation = useMutation({
    mutationFn: () => ticketsApi.reopen(ticketId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["customer", "ticket", ticketId] }),
        queryClient.invalidateQueries({ queryKey: ["customer", "tickets"] }),
        queryClient.invalidateQueries({ queryKey: ["customer", "dashboard"] }),
        invalidateNotificationQueries(queryClient),
      ]);
    },
  });

  if (ticketQuery.isPending) {
    return <LoadingState label="Loading ticket" />;
  }

  if (ticketQuery.isError) {
    return (
      <div className="space-y-5">
        <ErrorState
          message="This ticket could not be loaded. It may not exist or you may not have access."
          onRetry={() => void ticketQuery.refetch()}
        />
        <Button asChild variant="outline">
          <Link to="/customer/tickets">Back to my tickets</Link>
        </Button>
      </div>
    );
  }

  const ticket = ticketQuery.data.data;

  return (
    <div className="space-y-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            to="/customer/tickets"
            className="text-sm font-medium text-primary hover:underline"
          >
            ← Back to my tickets
          </Link>
          <p className="mt-4 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Ticket #{ticket.ticket_number}
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
            {ticket.subject}
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Created {formatDate(ticket.created_at)} · Updated {formatDate(ticket.updated_at)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <TicketStatusBadge status={ticket.status} />
          <TicketPriorityBadge priority={ticket.priority} />
          {ticket.status === "RESOLVED" ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={reopenMutation.isPending}
              onClick={() => void reopenMutation.mutateAsync()}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              {reopenMutation.isPending ? "Reopening" : "Reopen ticket"}
            </Button>
          ) : null}
        </div>
      </header>

      {reopenMutation.isError ? (
        <ErrorState
          message={getApiErrorMessage(
            reopenMutation.error,
            "This ticket could not be reopened.",
          )}
        />
      ) : null}

      <Card className="p-6">
        <h2 className="text-lg font-semibold">Request details</h2>
        <p className="mt-3 whitespace-pre-wrap text-sm text-foreground">
          {ticket.description}
        </p>
        {ticket.category ? (
          <p className="mt-4 text-xs text-muted-foreground">
            Category: {ticket.category.name}
          </p>
        ) : null}
      </Card>

      <AttachmentList ticketId={ticket.id} attachments={ticket.attachments} />
      <AttachmentUploader
        ticketId={ticket.id}
        currentCount={ticket.attachments.length}
      />

      <TicketConversation messages={ticket.messages} />
      <PublicReplyEditor ticketId={ticket.id} />
    </div>
  );
}
