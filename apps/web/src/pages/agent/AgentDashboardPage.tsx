import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/features/auth/auth-provider";
import {
  TicketPriorityBadge,
  TicketStatusBadge,
} from "@/features/tickets/ticket-badges";
import { ticketsApi } from "@/features/tickets/api";
import { formatDate } from "@/lib/format";
import type { TicketStatus } from "@/types/api";

export function AgentDashboardPage() {
  const { user } = useAuth();

  const ticketsQuery = useQuery({
    queryKey: ["agent", "dashboard", user?.id],
    queryFn: () =>
      ticketsApi.list({
        page: 1,
        pageSize: 100,
        sortBy: "updated_at",
        sortOrder: "desc",
      }),
  });

  const tickets = ticketsQuery.data?.data ?? [];
  const assignedToMe = tickets.filter(
    (ticket) => ticket.current_assignment?.assigned_to === user?.id,
  );
  const unassigned = tickets.filter((ticket) => !ticket.current_assignment);
  const countByStatus = (status: TicketStatus) =>
    tickets.filter((ticket) => ticket.status === status).length;

  const metrics = [
    { label: "Assigned to me", value: assignedToMe.length, to: "/agent/tickets?assignment=mine" },
    { label: "Available queue", value: unassigned.length, to: "/agent/tickets" },
    { label: "Open", value: countByStatus("OPEN"), to: "/agent/tickets?status=OPEN" },
    {
      label: "In progress",
      value: countByStatus("IN_PROGRESS"),
      to: "/agent/tickets?status=IN_PROGRESS",
    },
    {
      label: "Waiting for customer",
      value: countByStatus("WAITING_FOR_CUSTOMER"),
      to: "/agent/tickets?status=WAITING_FOR_CUSTOMER",
    },
    {
      label: "Resolved",
      value: countByStatus("RESOLVED"),
      to: "/agent/tickets?status=RESOLVED",
    },
  ];

  return (
    <div className="space-y-10">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-coral">
          Support workspace
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          Agent dashboard
        </h1>
        <p className="mt-3 text-muted-foreground">
          Review your queue and continue the most recent customer conversations.
        </p>
      </header>

      <section aria-label="Queue metrics" aria-busy={ticketsQuery.isPending}>
        {ticketsQuery.isPending ? (
          <LoadingState label="Loading your queues" />
        ) : ticketsQuery.isError ? (
          <ErrorState
            message="Your queues could not be loaded."
            onRetry={() => void ticketsQuery.refetch()}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {metrics.map((metric) => (
              <Link key={metric.label} to={metric.to} className="group">
                <Card className="h-full p-5 transition-shadow group-hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <p className="text-sm text-muted-foreground">{metric.label}</p>
                  <p className="mt-2 text-3xl font-semibold tracking-tight">
                    {metric.value}
                  </p>
                  <p className="mt-3 text-xs font-medium text-primary">Open queue →</p>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="recent-activity-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="recent-activity-heading"
              className="text-2xl font-semibold tracking-tight"
            >
              Recent activity
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Tickets you are permitted to view, ordered by last update.
            </p>
          </div>
          <Link
            to="/agent/tickets"
            className="text-sm font-medium text-primary hover:underline"
          >
            View all tickets
          </Link>
        </div>

        <div className="mt-5">
          {ticketsQuery.isPending ? (
            <LoadingState label="Loading recent activity" />
          ) : ticketsQuery.data?.data.length === 0 ? (
            <EmptyState
              title="No tickets in your queues"
              description="New customer requests and unassigned tickets will appear here."
            />
          ) : (
            <ul className="space-y-3">
              {tickets.slice(0, 5).map((ticket) => (
                <li key={ticket.id}>
                  <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <Link
                        to={`/agent/tickets/${ticket.id}`}
                        className="font-semibold hover:text-primary hover:underline"
                      >
                        {ticket.subject}
                      </Link>
                      <p className="mt-1 text-xs text-muted-foreground">
                        #{ticket.ticket_number} · Updated {formatDate(ticket.updated_at)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <TicketStatusBadge status={ticket.status} />
                      <TicketPriorityBadge priority={ticket.priority} />
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
