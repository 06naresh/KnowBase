import { Link } from "react-router-dom";

import { Card } from "@/components/ui/card";
import {
  TicketPriorityBadge,
  TicketStatusBadge,
} from "@/features/tickets/ticket-badges";
import { formatDate } from "@/lib/format";
import type { TicketData } from "@/types/api";

export function AgentTicketCard({ ticket }: { ticket: TicketData }) {
  const assignee = ticket.current_assignment?.assigned_to_name ?? "Unassigned";

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Ticket #{ticket.ticket_number}
          </p>
          <h3 className="mt-1 text-lg font-semibold">
            <Link
              to={`/agent/tickets/${ticket.id}`}
              className="hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {ticket.subject}
            </Link>
          </h3>
        </div>
        <div className="flex flex-wrap gap-2">
          <TicketStatusBadge status={ticket.status} />
          <TicketPriorityBadge priority={ticket.priority} />
        </div>
      </div>
      <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">
        {ticket.description}
      </p>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
        <span>Customer: {ticket.customer.first_name} {ticket.customer.last_name ?? ""}</span>
        <span>Assignee: {assignee}</span>
        <span>Updated {formatDate(ticket.updated_at)}</span>
      </div>
    </Card>
  );
}
