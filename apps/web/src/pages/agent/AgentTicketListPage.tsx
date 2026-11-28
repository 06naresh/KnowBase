import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { Pagination } from "@/components/common/pagination";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { AgentTicketCard } from "@/features/agent/agent-ticket-card";
import {
  humanizeTicketValue,
  ticketPriorities,
  ticketStatuses,
} from "@/features/agent/lifecycle";
import { useAuth } from "@/features/auth/auth-provider";
import { ticketsApi, type TicketQuery } from "@/features/tickets/api";
import type { TicketPriority, TicketStatus } from "@/types/api";

export function AgentTicketListPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get("search") ?? "";
  const status = searchParams.get("status") ?? "";
  const priority = searchParams.get("priority") ?? "";
  const categoryId = searchParams.get("category_id") ?? "";
  const assignment = searchParams.get("assignment") ?? "all";
  const sort = searchParams.get("sort") ?? "updated_desc";
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const [searchInput, setSearchInput] = useState(search);

  const categoriesQuery = useQuery({
    queryKey: ["agent", "ticket-categories"],
    queryFn: () => ticketsApi.listCategories(),
  });

  const query = useMemo<TicketQuery>(() => {
    const [sortBy, sortOrder] = (
      sort === "created_desc"
        ? ["created_at", "desc"]
        : sort === "created_asc"
          ? ["created_at", "asc"]
          : sort === "number_asc"
            ? ["ticket_number", "asc"]
            : ["updated_at", "desc"]
    ) as [
      "created_at" | "ticket_number" | "updated_at",
      "asc" | "desc",
    ];

    return {
      page,
      pageSize: 10,
      search,
      status: status as TicketStatus | "",
      priority: priority as TicketPriority | "",
      categoryId,
      assignedTo: assignment === "mine" ? user?.id : undefined,
      sortBy,
      sortOrder,
    };
  }, [assignment, categoryId, page, priority, search, sort, status, user?.id]);

  const ticketsQuery = useQuery({
    queryKey: ["agent", "tickets", query],
    queryFn: () => ticketsApi.list(query),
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

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateFilters({ search: searchInput.trim() });
  };

  const changePage = (nextPage: number) => {
    const next = new URLSearchParams(searchParams);
    next.set("page", String(nextPage));
    setSearchParams(next);
  };

  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-coral">
          Support queue
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          Ticket queue
        </h1>
        <p className="mt-3 text-muted-foreground">
          Search and filter only the tickets authorized for your role.
        </p>
      </header>

      <form role="search" onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="agent-ticket-search" className="sr-only">
          Search tickets
        </label>
        <Input
          id="agent-ticket-search"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="Search by subject, description, or number"
        />
        <Button type="submit" className="shrink-0">
          <Search className="h-4 w-4" aria-hidden="true" />
          Search
        </Button>
      </form>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="space-y-2">
          <Label htmlFor="agent-status-filter">Status</Label>
          <Select
            id="agent-status-filter"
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
          <Label htmlFor="agent-priority-filter">Priority</Label>
          <Select
            id="agent-priority-filter"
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
          <Label htmlFor="agent-category-filter">Category</Label>
          <Select
            id="agent-category-filter"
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
          <Label htmlFor="agent-assignment-filter">Assignment</Label>
          <Select
            id="agent-assignment-filter"
            value={assignment}
            onChange={(event) => updateFilters({ assignment: event.target.value })}
          >
            <option value="all">All available</option>
            <option value="mine">Assigned to me</option>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="agent-sort">Sort</Label>
          <Select
            id="agent-sort"
            value={sort}
            onChange={(event) => updateFilters({ sort: event.target.value })}
          >
            <option value="updated_desc">Recently updated</option>
            <option value="created_desc">Newest first</option>
            <option value="created_asc">Oldest first</option>
            <option value="number_asc">Ticket number</option>
          </Select>
        </div>
      </div>

      <section aria-label="Agent tickets" aria-busy={ticketsQuery.isPending}>
        {ticketsQuery.isPending ? (
          <LoadingState label="Loading tickets" />
        ) : ticketsQuery.isError ? (
          <ErrorState
            message="The ticket queue could not be loaded."
            onRetry={() => void ticketsQuery.refetch()}
          />
        ) : ticketsQuery.data.data.length === 0 ? (
          <EmptyState
            title="No tickets found"
            description="Try changing your filters or check back after a new request arrives."
            action={
              <Link to="/agent/dashboard" className="text-sm font-medium text-primary hover:underline">
                Back to dashboard
              </Link>
            }
          />
        ) : (
          <>
            <p className="mb-4 text-sm text-muted-foreground">
              {ticketsQuery.data.pagination.total_items} ticket
              {ticketsQuery.data.pagination.total_items === 1 ? "" : "s"}
            </p>
            <div className="space-y-4">
              {ticketsQuery.data.data.map((ticket) => (
                <AgentTicketCard key={ticket.id} ticket={ticket} />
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
    </div>
  );
}
