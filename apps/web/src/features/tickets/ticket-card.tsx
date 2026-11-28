import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";

import { Card } from "@/components/ui/card";
import { formatDate } from "@/lib/format";
import type { TicketData } from "@/types/api";

import { TicketPriorityBadge, TicketStatusBadge } from "./ticket-badges";

export function TicketCard({ ticket }: { ticket: TicketData }) {
  return (
    <Card className="p-5 transition-shadow hover:shadow-md">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Ticket #{ticket.ticket_number}
          </p>
          <h3 className="mt-1 truncate text-lg font-semibold">
            <Link
              to={`/customer/tickets/${ticket.id}`}
              className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring hover:text-primary"
            >
              {ticket.subject}
            </Link>
          </h3>
          <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
            {ticket.description}
          </p>
          <p className="mt-3 text-xs text-muted-foreground">
            {ticket.category?.name ?? "Uncategorized"} · Updated{" "}
            {formatDate(ticket.updated_at)}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <TicketStatusBadge status={ticket.status} />
          <TicketPriorityBadge priority={ticket.priority} />
          <ArrowUpRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        </div>
      </div>
    </Card>
  );
}
