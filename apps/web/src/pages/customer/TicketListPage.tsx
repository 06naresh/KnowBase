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
import { ticketsApi, type TicketQuery } from "@/features/tickets/api";
import { TicketCard } from "@/features/tickets/ticket-card";
import type { TicketPriority, TicketStatus } from "@/types/api";

const statusOptions: TicketStatus[] = [
  "OPEN",
  "IN_PROGRESS",
  "WAITING_FOR_CUSTOMER",
  "RESOLVED",
  "CLOSED",
];

const priorityOptions: TicketPriority[] = ["LOW", "MEDIUM", "HIGH", "URGENT"];

function humanize(value: string): string {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function TicketListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get("search") ?? "";
  const status = searchParams.get("status") ?? "";
  const priority = searchParams.get("priority") ?? "";
  const categoryId = searchParams.get("category_id") ?? "";
  const sort = searchParams.get("sort") ?? "updated_desc";
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const [searchInput, setSearchInput] = useState(search);

  const categoriesQuery = useQuery({
    queryKey: ["customer", "ticket-categories"],
    queryFn: () => ticketsApi.listCategories(),
  });

  const query = useMemo<TicketQuery>(() => {
    const [sortBy, sortOrder] = (
      sort === "created_asc"
        ? ["created_at", "asc"]
        : sort === "created_desc"
          ? ["created_at", "desc"]
          : ["updated_at", "desc"]
    ) as ["created_at" | "updated_at", "asc" | "desc"];
    return {
      page,
      pageSize: 10,
      search,
      status: status as TicketStatus | "",
      priority: priority as TicketPriority | "",
      categoryId,
      sortBy,
      sortOrder,
    };
  }, [categoryId, page, priority, search, sort, status]);

  const ticketsQuery = useQuery({
    queryKey: ["customer", "tickets", query],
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
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-coral">
            Support requests
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            My tickets
          </h1>
          <p className="mt-3 text-muted-foreground">
            Review your conversations with the support team.
          </p>
        </div>
        <Button asChild>
          <Link to="/customer/tickets/new">New ticket</Link>
        </Button>
      </header>

      <form role="search" onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="ticket-search" className="sr-only">
          Search tickets
        </label>
        <Input
          id="ticket-search"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="Search by subject, description, or number"
        />
        <Button type="submit" className="shrink-0">
          <Search className="h-4 w-4" aria-hidden="true" />
          Search
        </Button>
      </form>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2">
          <Label htmlFor="ticket-status-filter">Status</Label>
          <Select
            id="ticket-status-filter"
            value={status}
            onChange={(event) => updateFilters({ status: event.target.value })}
          >
            <option value="">All statuses</option>
            {statusOptions.map((option) => (
              <option key={option} value={option}>
                {humanize(option)}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="ticket-priority-filter">Priority</Label>
          <Select
            id="ticket-priority-filter"
            value={priority}
            onChange={(event) => updateFilters({ priority: event.target.value })}
          >
            <option value="">All priorities</option>
            {priorityOptions.map((option) => (
              <option key={option} value={option}>
                {humanize(option)}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="ticket-category-filter">Category</Label>
          <Select
            id="ticket-category-filter"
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
          <Label htmlFor="ticket-sort">Sort</Label>
          <Select
            id="ticket-sort"
            value={sort}
            onChange={(event) => updateFilters({ sort: event.target.value })}
          >
            <option value="updated_desc">Recently updated</option>
            <option value="created_desc">Newest first</option>
            <option value="created_asc">Oldest first</option>
          </Select>
        </div>
      </div>

      <section aria-label="Tickets" aria-busy={ticketsQuery.isPending}>
        {ticketsQuery.isPending ? (
          <LoadingState label="Loading tickets" />
        ) : ticketsQuery.isError ? (
          <ErrorState
            message="Your tickets could not be loaded."
            onRetry={() => void ticketsQuery.refetch()}
          />
        ) : ticketsQuery.data.data.length === 0 ? (
          <EmptyState
            title="No tickets found"
            description="Try changing your filters or create a new support request."
            action={
              <Button asChild>
                <Link to="/customer/tickets/new">New ticket</Link>
              </Button>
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
                <TicketCard key={ticket.id} ticket={ticket} />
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
