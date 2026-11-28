import { useQuery } from "@tanstack/react-query";

import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { Card } from "@/components/ui/card";
import { humanizeTicketValue } from "@/features/agent/lifecycle";
import { ticketsApi } from "@/features/tickets/api";
import { formatDate } from "@/lib/format";

export function AdminTicketHistoryPanel({ ticketId }: { ticketId: string }) {
  const historyQuery = useQuery({
    queryKey: ["admin", "ticket-history", ticketId],
    queryFn: () => ticketsApi.getHistory(ticketId),
  });

  const history = historyQuery.data?.data;
  const hasHistory = Boolean(
    history?.status_changes.length ||
      history?.assignment_changes.length ||
      history?.priority_changes.length,
  );

  return (
    <Card className="p-6">
      <h2 className="text-xl font-semibold tracking-tight">Ticket history</h2>
      {historyQuery.isPending ? (
        <LoadingState label="Loading ticket history" />
      ) : historyQuery.isError ? (
        <ErrorState
          message="Ticket history could not be loaded."
          onRetry={() => void historyQuery.refetch()}
        />
      ) : !hasHistory || !history ? (
        <EmptyState
          title="No activity yet"
          description="Status, assignment, and priority changes will appear here."
        />
      ) : (
        <div className="mt-4 grid gap-6 lg:grid-cols-3">
          <HistoryList
            title="Status changes"
            items={history.status_changes.map((entry) => ({
              id: entry.id,
              label: `${humanizeTicketValue(entry.old_status ?? "New")} → ${humanizeTicketValue(entry.new_status)}`,
              detail: entry.change_reason,
              createdAt: entry.created_at,
            }))}
          />
          <HistoryList
            title="Assignments"
            items={history.assignment_changes.map((entry) => ({
              id: entry.id,
              label: entry.assigned_to_name ?? "Unassigned",
              detail: entry.assignment_note,
              createdAt: entry.assigned_at,
            }))}
          />
          <HistoryList
            title="Priority changes"
            items={history.priority_changes.map((entry) => ({
              id: entry.id,
              label: `${humanizeTicketValue(entry.old_value ?? "None")} → ${humanizeTicketValue(entry.new_value)}`,
              detail: entry.change_reason,
              createdAt: entry.created_at,
            }))}
          />
        </div>
      )}
    </Card>
  );
}

interface HistoryListProps {
  title: string;
  items: Array<{
    id: string;
    label: string;
    detail: string | null;
    createdAt: string;
  }>;
}

function HistoryList({ title, items }: HistoryListProps) {
  return (
    <section>
      <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </h3>
      {items.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">No records</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {items.map((item) => (
            <li key={item.id} className="text-sm">
              <p className="font-medium">{item.label}</p>
              <p className="text-xs text-muted-foreground">
                {formatDate(item.createdAt)}
              </p>
              {item.detail ? (
                <p className="mt-1 text-muted-foreground">{item.detail}</p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
