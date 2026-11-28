import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";

import { Pagination } from "@/components/common/pagination";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { adminApi, type AuditLogQuery } from "@/features/admin/api";
import { formatDate } from "@/lib/format";

interface AuditFilters {
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  createdFrom: string;
  createdTo: string;
}

const emptyFilters: AuditFilters = {
  actorId: "",
  action: "",
  entityType: "",
  entityId: "",
  createdFrom: "",
  createdTo: "",
};

const safeDetailKeys = new Set([
  "action",
  "actor_email",
  "article_id",
  "category_id",
  "email",
  "faq_id",
  "field",
  "first_name",
  "is_active",
  "is_featured",
  "is_published",
  "last_name",
  "name",
  "new_priority",
  "new_role",
  "new_status",
  "new_value",
  "old_priority",
  "old_role",
  "old_status",
  "old_value",
  "reason",
  "role",
  "ticket_id",
  "user_id",
]);

function getSafeDetails(details: Record<string, unknown> | null) {
  if (!details) {
    return [];
  }

  return Object.entries(details)
    .filter(([key, value]) => {
      const primitive =
        typeof value === "string" ||
        typeof value === "number" ||
        typeof value === "boolean";
      return safeDetailKeys.has(key) && primitive;
    })
    .map(([key, value]) => ({
      label: key.replace(/_/g, " "),
      value: String(value).slice(0, 200),
    }));
}

export function AdminAuditLogsPage() {
  const [draftFilters, setDraftFilters] = useState<AuditFilters>(emptyFilters);
  const [appliedFilters, setAppliedFilters] = useState<AuditFilters>(emptyFilters);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState("");

  const query = useMemo<AuditLogQuery>(
    () => ({
      page,
      pageSize: 10,
      actorId: appliedFilters.actorId || undefined,
      action: appliedFilters.action || undefined,
      entityType: appliedFilters.entityType || undefined,
      entityId: appliedFilters.entityId || undefined,
      createdFrom: appliedFilters.createdFrom
        ? `${appliedFilters.createdFrom}T00:00:00Z`
        : undefined,
      createdTo: appliedFilters.createdTo
        ? `${appliedFilters.createdTo}T23:59:59Z`
        : undefined,
    }),
    [appliedFilters, page],
  );

  const logsQuery = useQuery({
    queryKey: ["admin", "audit-logs", query],
    queryFn: () => adminApi.listAuditLogs(query),
  });

  const detailQuery = useQuery({
    queryKey: ["admin", "audit-log", selectedId],
    queryFn: () => adminApi.getAuditLog(selectedId),
    enabled: selectedId.length > 0,
  });

  const updateFilter = (key: keyof AuditFilters, value: string) => {
    setDraftFilters((current) => ({ ...current, [key]: value }));
  };

  const applyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAppliedFilters(draftFilters);
    setPage(1);
    setSelectedId("");
  };

  const logs = logsQuery.data?.data ?? [];
  const detail = detailQuery.data?.data;
  const detailEntries = getSafeDetails(detail?.details ?? null);

  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-coral">
          Administration
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          Audit logs
        </h1>
        <p className="mt-3 text-muted-foreground">
          Review recorded administrative and support activity. Records are read-only.
        </p>
      </header>

      <Card className="p-6">
        <h2 className="text-lg font-semibold">Filter records</h2>
        <form
          role="search"
          onSubmit={applyFilters}
          className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          <div className="space-y-2">
            <Label htmlFor="audit-actor-filter">Actor ID</Label>
            <Input
              id="audit-actor-filter"
              value={draftFilters.actorId}
              onChange={(event) => updateFilter("actorId", event.target.value)}
              placeholder="User identifier"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="audit-action-filter">Action</Label>
            <Input
              id="audit-action-filter"
              value={draftFilters.action}
              onChange={(event) => updateFilter("action", event.target.value)}
              placeholder="e.g. USER_ROLE_CHANGED"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="audit-entity-type-filter">Entity type</Label>
            <Input
              id="audit-entity-type-filter"
              value={draftFilters.entityType}
              onChange={(event) => updateFilter("entityType", event.target.value)}
              placeholder="e.g. user"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="audit-entity-id-filter">Entity ID</Label>
            <Input
              id="audit-entity-id-filter"
              value={draftFilters.entityId}
              onChange={(event) => updateFilter("entityId", event.target.value)}
              placeholder="Record identifier"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="audit-date-from">From</Label>
            <Input
              id="audit-date-from"
              type="date"
              value={draftFilters.createdFrom}
              onChange={(event) => updateFilter("createdFrom", event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="audit-date-to">To</Label>
            <Input
              id="audit-date-to"
              type="date"
              value={draftFilters.createdTo}
              onChange={(event) => updateFilter("createdTo", event.target.value)}
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <Button type="submit">
              <Search className="h-4 w-4" aria-hidden="true" />
              Search logs
            </Button>
          </div>
        </form>
      </Card>

      <section aria-label="Audit log records" aria-busy={logsQuery.isPending}>
        {logsQuery.isPending ? (
          <LoadingState label="Loading audit logs" />
        ) : logsQuery.isError ? (
          <ErrorState
            message="Audit logs could not be loaded."
            onRetry={() => void logsQuery.refetch()}
          />
        ) : logs.length === 0 ? (
          <EmptyState
            title="No audit records"
            description="Try different filters or check back after an administrative action."
          />
        ) : (
          <Card className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="px-5 py-3">Actor</th>
                  <th scope="col" className="px-5 py-3">Action</th>
                  <th scope="col" className="px-5 py-3">Entity</th>
                  <th scope="col" className="px-5 py-3">Timestamp</th>
                  <th scope="col" className="px-5 py-3"><span className="sr-only">Details</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-5 py-4">{log.actor_email ?? "System"}</td>
                    <td className="px-5 py-4">
                      <Badge variant="outline">{log.action}</Badge>
                    </td>
                    <td className="px-5 py-4">
                      {log.entity_type}
                      {log.entity_id ? (
                        <span className="block text-xs text-muted-foreground">
                          {log.entity_id}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-5 py-4 text-muted-foreground">
                      {formatDate(log.created_at)}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedId(log.id)}
                      >
                        View details
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </section>

      {logsQuery.data ? (
        <Pagination
          page={page}
          totalPages={logsQuery.data.pagination.total_pages}
          onPageChange={setPage}
        />
      ) : null}

      {selectedId ? (
        <Card className="space-y-4 p-6" aria-label="Audit log details">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold tracking-tight">Audit log details</h2>
            <Button type="button" variant="ghost" onClick={() => setSelectedId("")}>
              Close details
            </Button>
          </div>
          {detailQuery.isPending ? (
            <LoadingState label="Loading audit log details" />
          ) : detailQuery.isError ? (
            <ErrorState
              message="Audit log details could not be loaded."
              onRetry={() => void detailQuery.refetch()}
            />
          ) : detail ? (
            <dl className="grid gap-4 sm:grid-cols-2">
              <Detail label="Actor" value={detail.actor_email ?? "System"} />
              <Detail label="Action" value={detail.action} />
              <Detail label="Entity" value={`${detail.entity_type}${detail.entity_id ? ` · ${detail.entity_id}` : ""}`} />
              <Detail label="Timestamp" value={formatDate(detail.created_at)} />
              <Detail label="IP address" value={detail.ip_address ?? "Not recorded"} />
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Safe details
                </dt>
                <dd className="mt-1 text-sm">
                  {detailEntries.length === 0 ? (
                    <span className="text-muted-foreground">No displayable details.</span>
                  ) : (
                    <ul className="space-y-1">
                      {detailEntries.map((entry) => (
                        <li key={entry.label}>
                          <span className="font-medium">{entry.label}:</span> {entry.value}
                        </li>
                      ))}
                    </ul>
                  )}
                </dd>
              </div>
            </dl>
          ) : null}
        </Card>
      ) : null}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1 text-sm">{value}</dd>
    </div>
  );
}
