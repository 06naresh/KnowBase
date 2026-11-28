import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";

import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { Card } from "@/components/ui/card";
import { AgentAttachmentList } from "@/features/agent/agent-attachment-list";
import { AgentConversation } from "@/features/agent/agent-conversation";
import { AgentPublicReplyEditor } from "@/features/agent/agent-public-reply-editor";
import { AssignmentControls } from "@/features/agent/assignment-controls";
import { InternalNotesPanel } from "@/features/agent/internal-notes-panel";
import { TicketControls } from "@/features/agent/ticket-controls";
import { TicketHistoryPanel } from "@/features/agent/ticket-history-panel";
import { useAuth } from "@/features/auth/auth-provider";
import { ticketsApi } from "@/features/tickets/api";
import {
  TicketPriorityBadge,
  TicketStatusBadge,
} from "@/features/tickets/ticket-badges";
import { formatDate } from "@/lib/format";

export function AgentTicketWorkspacePage() {
  const { ticketId = "" } = useParams();
  const { user } = useAuth();

  const ticketQuery = useQuery({
    queryKey: ["agent", "ticket", ticketId],
    queryFn: () => ticketsApi.get(ticketId),
    enabled: ticketId.length > 0,
  });

  if (ticketQuery.isPending) {
    return <LoadingState label="Loading ticket workspace" />;
  }

  if (ticketQuery.isError) {
    return (
      <div className="space-y-5">
        <ErrorState
          message="This ticket is unavailable. It may not exist or it may not be in your authorized queue."
          onRetry={() => void ticketQuery.refetch()}
        />
        <ButtonLink />
      </div>
    );
  }

  const ticket = ticketQuery.data.data;
  const actorName = [user?.first_name, user?.last_name].filter(Boolean).join(" ") || user?.email || "Agent";

  return (
    <div className="space-y-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            to="/agent/tickets"
            className="text-sm font-medium text-primary hover:underline"
          >
            ← Back to ticket queue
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
        <div className="flex flex-wrap gap-2">
          <TicketStatusBadge status={ticket.status} />
          <TicketPriorityBadge priority={ticket.priority} />
        </div>
      </header>

      <Card className="p-6">
        <h2 className="text-lg font-semibold">Ticket summary</h2>
        <p className="mt-3 whitespace-pre-wrap text-sm text-foreground">
          {ticket.description}
        </p>
        <div className="mt-4 grid gap-3 text-sm text-muted-foreground sm:grid-cols-3">
          <p>
            <span className="font-medium text-foreground">Customer:</span>{" "}
            {ticket.customer.first_name} {ticket.customer.last_name ?? ""}
          </p>
          <p>
            <span className="font-medium text-foreground">Email:</span>{" "}
            {ticket.customer.email}
          </p>
          <p>
            <span className="font-medium text-foreground">Category:</span>{" "}
            {ticket.category?.name ?? "Uncategorized"}
          </p>
        </div>
      </Card>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
        <div className="space-y-8">
          <AgentConversation messages={ticket.messages} />
          <AgentPublicReplyEditor ticketId={ticket.id} />
          <InternalNotesPanel ticketId={ticket.id} />
        </div>
        <div className="space-y-6">
          <AssignmentControls
            ticketId={ticket.id}
            actorId={user?.id ?? ""}
            actorName={actorName}
            currentAssignment={ticket.current_assignment}
          />
          <TicketControls
            ticketId={ticket.id}
            status={ticket.status}
            priority={ticket.priority}
          />
        </div>
      </div>

      <AgentAttachmentList ticketId={ticket.id} attachments={ticket.attachments} />
      <TicketHistoryPanel ticketId={ticket.id} />
    </div>
  );
}

function ButtonLink() {
  return (
    <Link
      to="/agent/tickets"
      className="inline-flex rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-secondary"
    >
      Back to ticket queue
    </Link>
  );
}
