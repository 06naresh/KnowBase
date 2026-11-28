import { useQuery } from "@tanstack/react-query";
import { PlusCircle } from "lucide-react";
import { Link } from "react-router-dom";

import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/features/auth/auth-provider";
import { knowledgeApi } from "@/features/knowledge/api";
import {
  TicketPriorityBadge,
  TicketStatusBadge,
} from "@/features/tickets/ticket-badges";
import { ticketsApi } from "@/features/tickets/api";
import { formatDate } from "@/lib/format";
import type { TicketStatus } from "@/types/api";

const countedStatuses: TicketStatus[] = [
  "OPEN",
  "IN_PROGRESS",
  "WAITING_FOR_CUSTOMER",
  "RESOLVED",
  "CLOSED",
];

export function CustomerDashboardPage() {
  const { user } = useAuth();

  const dashboardQuery = useQuery({
    queryKey: ["customer", "dashboard"],
    queryFn: async () => {
      const [counts, recent, featured] = await Promise.all([
        Promise.all(
          countedStatuses.map((status) =>
            ticketsApi
              .list({ status, page: 1, pageSize: 1 })
              .then((response) => response.pagination.total_items),
          ),
        ),
        ticketsApi.list({
          page: 1,
          pageSize: 5,
          sortBy: "updated_at",
          sortOrder: "desc",
        }),
        knowledgeApi.listArticles({ featured: true, pageSize: 3 }),
      ]);

      return {
        counts: Object.fromEntries(
          countedStatuses.map((status, index) => [status, counts[index] ?? 0]),
        ) as Record<TicketStatus, number>,
        recent: recent.data,
        total: recent.pagination.total_items,
        featured: featured.data,
      };
    },
  });

  return (
    <div className="space-y-10">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-coral">
            Customer portal
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Welcome back{user?.first_name ? `, ${user.first_name}` : ""}
          </h1>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            Check the status of your support requests and find answers quickly.
          </p>
        </div>
        <Button asChild>
          <Link to="/customer/tickets/new">
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            New ticket
          </Link>
        </Button>
      </header>

      {dashboardQuery.isPending ? (
        <LoadingState label="Loading dashboard" />
      ) : dashboardQuery.isError ? (
        <ErrorState
          message="Your dashboard could not be loaded."
          onRetry={() => void dashboardQuery.refetch()}
        />
      ) : (
        <>
          <section aria-label="Ticket summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryCard label="Total tickets" value={dashboardQuery.data.total} />
            <SummaryCard
              label="Open"
              value={dashboardQuery.data.counts.OPEN}
            />
            <SummaryCard
              label="In progress"
              value={dashboardQuery.data.counts.IN_PROGRESS}
            />
            <SummaryCard
              label="Resolved"
              value={dashboardQuery.data.counts.RESOLVED}
            />
          </section>

          <section aria-labelledby="recent-tickets-heading">
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 id="recent-tickets-heading" className="text-xl font-semibold tracking-tight">
                Recent tickets
              </h2>
              <Link to="/customer/tickets" className="text-sm font-medium text-primary hover:underline">
                View all
              </Link>
            </div>
            {dashboardQuery.data.recent.length === 0 ? (
              <EmptyState
                title="No tickets yet"
                description="When you submit a support request, it will appear here."
                action={
                  <Button asChild>
                    <Link to="/customer/tickets/new">Create your first ticket</Link>
                  </Button>
                }
              />
            ) : (
              <ul className="space-y-3">
                {dashboardQuery.data.recent.map((ticket) => (
                  <li key={ticket.id}>
                    <Card className="p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                          <Link
                            to={`/customer/tickets/${ticket.id}`}
                            className="rounded-sm font-medium hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            {ticket.subject}
                          </Link>
                          <p className="mt-1 text-xs text-muted-foreground">
                            #{ticket.ticket_number} · Updated {formatDate(ticket.updated_at)}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <TicketStatusBadge status={ticket.status} />
                          <TicketPriorityBadge priority={ticket.priority} />
                        </div>
                      </div>
                    </Card>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {dashboardQuery.data.featured.length > 0 ? (
            <section aria-labelledby="featured-help-heading">
              <h2 id="featured-help-heading" className="mb-4 text-xl font-semibold tracking-tight">
                Featured help articles
              </h2>
              <div className="grid gap-4 md:grid-cols-3">
                {dashboardQuery.data.featured.map((article) => (
                  <Card key={article.id} className="p-5">
                    <h3 className="font-semibold">
                      <Link
                        to={`/knowledge/${article.slug}`}
                        className="rounded-sm hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {article.title}
                      </Link>
                    </h3>
                    {article.summary ? (
                      <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">
                        {article.summary}
                      </p>
                    ) : null}
                  </Card>
                ))}
              </div>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-semibold tracking-tight">{value}</p>
      </CardContent>
    </Card>
  );
}
