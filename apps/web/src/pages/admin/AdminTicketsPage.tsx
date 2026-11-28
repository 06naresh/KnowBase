import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";

import { Pagination } from "@/components/common/pagination";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { adminApi } from "@/features/admin/api";
import { AgentAttachmentList } from "@/features/agent/agent-attachment-list";
import { AgentConversation } from "@/features/agent/agent-conversation";
import {
  humanizeTicketValue,
  ticketPriorities,
  ticketStatuses,
} from "@/features/agent/lifecycle";
import { useAuth } from "@/features/auth/auth-provider";
import { ticketsApi, type TicketQuery } from "@/features/tickets/api";
import {
  TicketPriorityBadge,
  TicketStatusBadge,
} from "@/features/tickets/ticket-badges";
import { formatDate } from "@/lib/format";
import type { TicketData, TicketDetailData } from "@/types/api";

import { AdminInternalNotesPanel } from "./admin-internal-notes-panel";
import { AdminTicketControls } from "./admin-ticket-controls";
import { AdminTicketHistoryPanel } from "./admin-ticket-history-panel";

export function AdminTicketsPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get("search") ?? "";
  const status = searchParams.get("status") ?? "";
  const priority = searchParams.get("priority") ?? "";
  const categoryId = searchParams.get("category_id") ?? "";
  const assignment = searchParams.get("assignment") ?? "all";
  const selectedId = searchParams.get("ticket") ?? "";
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const [searchInput, setSearchInput] = useState(search);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  const categoriesQuery = useQuery({
    queryKey: ["admin", "ticket-categories"],
    queryFn: () => ticketsApi.listCategories(),
  });

  const assignableUsersQuery = useQuery({
    queryKey: ["admin", "assignable-users"],
    queryFn: () => adminApi.listUsers({ page: 1, pageSize: 100 }),
    select: (response) =>
      response.data
        .filter(
          (candidate) =>
            candidate.role === "AGENT" || candidate.role === "ADMIN",
        )
        .map((candidate) => ({
          id: candidate.id,
          name: [candidate.first_name, candidate.last_name]
            .filter(Boolean)
            .join(" ") || candidate.email,
        })),
  });

  const query = useMemo<TicketQuery>(() => {
    return {
      page,
      pageSize: 10,
      search,
      status: status as TicketQuery["status"],
      priority: priority as TicketQuery["priority"],
      categoryId,
      assignedTo:
        assignment === "mine" ? user?.id : assignment === "all" ? undefined : assignment,
      sortBy: "updated_at",
      sortOrder: "desc",
    };
  }, [assignment, categoryId, page, priority, search, status, user?.id]);

  const ticketsQuery = useQuery({
    queryKey: ["admin", "tickets", query],
    queryFn: () => ticketsApi.list(query),
  });

  const ticketQuery = useQuery({
    queryKey: ["admin", "ticket", selectedId],
    queryFn: () => ticketsApi.get(selectedId),
    enabled: selectedId.length > 0,
  });

  const updateFilters = (updates: Record<string, string>) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(updates)) {
      if (value) {
        next.set(key, value);
      } else {
        next.delete(key);
      }
    }
    next.delete("page");
    setSearchParams(next);
  };

  const openTicket = (ticketId: string) => {
    const next = new URLSearchParams(searchParams);
    next.set("ticket", ticketId);
    setSearchParams(next);
  };

  const closeTicket = () => {
    const next = new URLSearchParams(searchParams);
    next.delete("ticket");
    setSearchParams(next);
  };

  const changePage = (nextPage: number) => {
    const next = new URLSearchParams(searchParams);
    next.set("page", String(nextPage));
    setSearchParams(next);
  };

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateFilters({ search: searchInput.trim() });
  };

  const assignableUsers = assignableUsersQuery.data ?? [];

  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-coral">
          Administration
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          Ticket administration
        </h1>
        <p className="mt-3 text-muted-foreground">
          Review the full ticket queue and manage assignments, lifecycle, priority,
          public conversation, and support-team notes.
        </p>
      </header>

      <form role="search" onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="admin-ticket-search" className="sr-only">
          Search all tickets
        </label>
        <Input
          id="admin-ticket-search"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="Search subject, description, or number"
        />
        <Button type="submit" className="shrink-0">
          <Search className="h-4 w-4" aria-hidden="true" />
          Search
        </Button>
      </form>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2">
          <Label htmlFor="admin-status-filter">Status</Label>
          <Select
            id="admin-status-filter"
            value={status}
            onChange={(event) => updateFilters({ status: event.target.value })}
          >
            <option value="">All statuses</option>
            {ticketStatuses.map((option) => (
              <option key={option} value={option}>
                {humanizeTicketValue(option)}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="admin-priority-filter">Priority</Label>
          <Select
            id="admin-priority-filter"
            value={priority}
            onChange={(event) => updateFilters({ priority: event.target.value })}
          >
            <option value="">All priorities</option>
            {ticketPriorities.map((option) => (
              <option key={option} value={option}>
                {humanizeTicketValue(option)}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="admin-category-filter">Category</Label>
          <Select
            id="admin-category-filter"
            value={categoryId}
            onChange={(event) => updateFilters({ category_id: event.target.value })}
          >
            <option value="">All categories</option>
            {categoriesQuery.data?.data.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="admin-assignment-filter">Assignment</Label>
          <Select
            id="admin-assignment-filter"
            value={assignment}
            onChange={(event) => updateFilters({ assignment: event.target.value })}
          >
            <option value="all">All assignments</option>
            <option value="mine">Assigned to me</option>
            {assignableUsers.map((candidate) => (
              <option key={candidate.id} value={candidate.id}>
                {candidate.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <section aria-label="All tickets" aria-busy={ticketsQuery.isPending}>
        {ticketsQuery.isPending ? (
          <LoadingState label="Loading all tickets" />
        ) : ticketsQuery.isError ? (
          <ErrorState
            message="The ticket queue could not be loaded."
            onRetry={() => void ticketsQuery.refetch()}
          />
        ) : ticketsQuery.data.data.length === 0 ? (
          <EmptyState
            title="No tickets found"
            description="Try different filters or check back after a new request arrives."
          />
        ) : (
          <>
            <p className="mb-4 text-sm text-muted-foreground">
              {ticketsQuery.data.pagination.total_items} ticket
              {ticketsQuery.data.pagination.total_items === 1 ? "" : "s"}
            </p>
            <div className="space-y-4">
              {ticketsQuery.data.data.map((ticket) => (
                <AdminTicketCard
                  key={ticket.id}
                  ticket={ticket}
                  selected={ticket.id === selectedId}
                  onOpen={() => openTicket(ticket.id)}
                />
              ))}
            </div>
            <Pagination
              page={page}
              totalPages={ticketsQuery.data.pagination.total_pages}
              onPageChange={changePage}
            />
          </>
        )}
      </section>

      <section aria-label="Selected ticket workspace" className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-semibold tracking-tight">Ticket workspace</h2>
          {selectedId ? (
            <Button type="button" variant="ghost" onClick={closeTicket}>
              Close ticket
            </Button>
          ) : null}
        </div>

        {!selectedId ? (
          <EmptyState
            title="Select a ticket"
            description="Choose a ticket above to review its details and manage it."
          />
        ) : ticketQuery.isPending ? (
          <LoadingState label="Loading selected ticket" />
        ) : ticketQuery.isError ? (
          <ErrorState
            message="This ticket is unavailable or you are not authorized to view it."
            onRetry={() => void ticketQuery.refetch()}
          />
        ) : (
          <AdminTicketWorkspace
            ticket={ticketQuery.data.data}
            assignableUsers={assignableUsers}
          />
        )}
      </section>
    </div>
  );
}

function AdminTicketCard({
  ticket,
  selected,
  onOpen,
}: {
  ticket: TicketData;
  selected: boolean;
  onOpen: () => void;
}) {
  const assignee = ticket.current_assignment?.assigned_to_name ?? "Unassigned";

  return (
    <Card className={selected ? "border-primary p-5 shadow-md" : "p-5"}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Ticket #{ticket.ticket_number}
          </p>
          <button
            type="button"
            onClick={onOpen}
            className="mt-1 text-left text-lg font-semibold hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {ticket.subject}
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          <TicketStatusBadge status={ticket.status} />
          <TicketPriorityBadge priority={ticket.priority} />
          {selected ? <Badge>Selected</Badge> : null}
        </div>
      </div>
      <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">
        {ticket.description}
      </p>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
        <span>
          Customer: {ticket.customer.first_name} {ticket.customer.last_name ?? ""}
        </span>
        <span>Assignee: {assignee}</span>
        <span>Updated {formatDate(ticket.updated_at)}</span>
      </div>
    </Card>
  );
}

function AdminTicketWorkspace({
  ticket,
  assignableUsers,
}: {
  ticket: TicketDetailData;
  assignableUsers: Array<{ id: string; name: string }>;
}) {
  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Ticket #{ticket.ticket_number}
          </p>
          <h3 className="mt-1 text-2xl font-semibold tracking-tight">
            {ticket.subject}
          </h3>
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
        <h3 className="text-lg font-semibold">Ticket summary</h3>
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
          <section aria-label="Customer-visible public conversation">
            <AgentConversation messages={ticket.messages} />
          </section>
          <AdminInternalNotesPanel ticketId={ticket.id} />
        </div>
        <div className="space-y-6">
          <AdminTicketControls ticket={ticket} assignableUsers={assignableUsers} />
        </div>
      </div>

      <AgentAttachmentList ticketId={ticket.id} attachments={ticket.attachments} />
      <AdminTicketHistoryPanel ticketId={ticket.id} />
    </div>
  );
}
