import { useQuery } from "@tanstack/react-query";

import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { Card } from "@/components/ui/card";
import { adminApi } from "@/features/admin/api";

export function AdminDashboardPage() {
  const dashboardQuery = useQuery({
    queryKey: ["admin", "dashboard"],
    queryFn: () => adminApi.dashboard(),
  });
  const usersQuery = useQuery({
    queryKey: ["admin", "user-summary"],
    queryFn: () => adminApi.userSummary(),
  });
  const ticketsQuery = useQuery({
    queryKey: ["admin", "ticket-summary"],
    queryFn: () => adminApi.ticketSummary(),
  });
  const statisticsQuery = useQuery({
    queryKey: ["admin", "statistics"],
    queryFn: () => adminApi.statistics(),
  });
  const agentsQuery = useQuery({
    queryKey: ["admin", "agent-report"],
    queryFn: () => adminApi.agentReport(),
  });
  const categoriesQuery = useQuery({
    queryKey: ["admin", "category-report"],
    queryFn: () => adminApi.categoryReport(),
  });

  const queries = [
    dashboardQuery,
    usersQuery,
    ticketsQuery,
    statisticsQuery,
    agentsQuery,
    categoriesQuery,
  ];

  const header = (
    <header>
      <p className="text-sm font-semibold uppercase tracking-wide text-coral">
        Administration
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
        Admin dashboard
      </h1>
      <p className="mt-3 text-muted-foreground">
        Review support activity, account growth, published help content, and team workload.
      </p>
    </header>
  );

  if (queries.some((query) => query.isPending)) {
    return (
      <div className="space-y-10">
        {header}
        <LoadingState label="Loading admin dashboard" />
      </div>
    );
  }

  if (queries.some((query) => query.isError)) {
    return (
      <div className="space-y-10">
        {header}
        <ErrorState
          message="The admin dashboard could not be loaded."
          onRetry={() => {
            for (const query of queries) {
              void query.refetch();
            }
          }}
        />
      </div>
    );
  }

  const dashboard = dashboardQuery.data?.data;
  const users = usersQuery.data?.data;
  const tickets = ticketsQuery.data?.data;
  const statistics = statisticsQuery.data?.data;
  const agents = agentsQuery.data?.data;
  const categories = categoriesQuery.data?.data;

  if (!dashboard || !users || !tickets || !statistics || !agents || !categories) {
    return (
      <div className="space-y-10">
        {header}
        <ErrorState message="The admin dashboard returned incomplete data." />
      </div>
    );
  }

  const ticketStatuses = [
    { label: "Open", value: tickets.open_tickets },
    { label: "In progress", value: tickets.in_progress_tickets },
    { label: "Waiting for customer", value: tickets.waiting_for_customer_tickets },
    { label: "Resolved", value: tickets.resolved_tickets },
    { label: "Closed", value: tickets.closed_tickets },
  ];

  const averageResolution =
    statistics.average_resolution_hours === null
      ? "Not available yet"
      : `${statistics.average_resolution_hours.toFixed(1)} hours`;

  return (
    <div className="space-y-10">
      {header}

      <section aria-labelledby="admin-ticket-status-heading">
        <h2 id="admin-ticket-status-heading" className="text-xl font-semibold tracking-tight">
          Ticket status
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <MetricCard label="Total tickets" value={tickets.total_tickets} />
          {ticketStatuses.map((status) => (
            <MetricCard key={status.label} label={status.label} value={status.value} />
          ))}
        </div>
      </section>

      <section aria-labelledby="admin-user-counts-heading">
        <h2 id="admin-user-counts-heading" className="text-xl font-semibold tracking-tight">
          Accounts
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard label="Total users" value={users.total_users} />
          <MetricCard label="Active users" value={users.active_users} />
          <MetricCard label="Inactive users" value={users.inactive_users} />
          <MetricCard label="Deleted users" value={users.deleted_users} />
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <MetricCard label="Customers" value={users.users_by_role.CUSTOMER} />
          <MetricCard label="Agents" value={users.users_by_role.AGENT} />
          <MetricCard label="Administrators" value={users.users_by_role.ADMIN} />
        </div>
      </section>

      <section aria-labelledby="admin-content-heading">
        <h2 id="admin-content-heading" className="text-xl font-semibold tracking-tight">
          Help content and performance
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <MetricCard label="Published articles" value={dashboard.published_articles} />
          <MetricCard label="Published FAQs" value={dashboard.published_faqs} />
          <MetricCard label="Average resolution time" value={averageResolution} />
        </div>
      </section>

      <section aria-labelledby="admin-category-heading">
        <h2 id="admin-category-heading" className="text-xl font-semibold tracking-tight">
          Category distribution
        </h2>
        <div className="mt-4">
          {categories.categories.length === 0 ? (
            <EmptyState
              title="No category data available"
              description="Ticket counts by category will appear once categorized tickets exist."
            />
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {categories.categories.map((category) => (
                <li key={category.category_id}>
                  <Card className="flex items-center justify-between gap-3 p-4">
                    <span className="font-medium">{category.name}</span>
                    <span className="text-sm text-muted-foreground">
                      {category.ticket_count} tickets
                    </span>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section aria-labelledby="admin-agent-heading">
        <h2 id="admin-agent-heading" className="text-xl font-semibold tracking-tight">
          Agent workload
        </h2>
        <div className="mt-4">
          {agents.agents.length === 0 ? (
            <EmptyState
              title="No agent workload available"
              description="Assignment and resolution counts will appear when agents have ticket activity."
            />
          ) : (
            <ul className="space-y-3">
              {agents.agents.map((agent) => (
                <li key={agent.agent_id}>
                  <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <span className="font-medium">{agent.name}</span>
                    <span className="text-sm text-muted-foreground">
                      {agent.assigned_count} assigned · {agent.resolved_count} resolved
                    </span>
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

function MetricCard({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <Card data-metric={label} className="p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 text-3xl font-semibold tracking-tight">{value}</p>
    </Card>
  );
}
