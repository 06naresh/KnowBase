import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";

import { Pagination } from "@/components/common/pagination";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { faqApi } from "@/features/faqs/api";
import { FaqAccordion } from "@/features/faqs/faq-accordion";

export function FaqPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get("search") ?? "";
  const categoryId = searchParams.get("category_id") ?? "";
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const [searchInput, setSearchInput] = useState(search);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  const faqsQuery = useQuery({
    queryKey: ["faqs", "list", { search, categoryId, page }],
    queryFn: () => faqApi.listFaqs({ search, categoryId, page, pageSize: 20 }),
  });

  const categoriesQuery = useQuery({
    queryKey: ["faqs", "categories"],
    queryFn: () => faqApi.listCategories(),
  });

  const updateFilters = (updates: Record<string, string | null>) => {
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

  const changePage = (nextPage: number) => {
    const next = new URLSearchParams(searchParams);
    next.set("page", String(nextPage));
    setSearchParams(next);
  };

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateFilters({ search: searchInput.trim() || null });
  };

  return (
    <div className="space-y-10">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-coral">
          Quick answers
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          Frequently asked questions
        </h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Browse common questions or search for a specific answer.
        </p>
      </header>

      <form role="search" onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="faq-search" className="sr-only">
          Search FAQs
        </label>
        <Input
          id="faq-search"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="Search questions and answers"
        />
        <Button type="submit" className="shrink-0">
          <Search className="h-4 w-4" aria-hidden="true" />
          Search
        </Button>
      </form>

      <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
        <aside aria-label="FAQ categories">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Categories
          </h2>
          {categoriesQuery.isPending ? (
            <LoadingState label="Loading FAQ categories" />
          ) : categoriesQuery.isError ? (
            <ErrorState message="FAQ categories could not be loaded." />
          ) : (
            <div className="flex flex-wrap gap-2 lg:flex-col">
              <Button
                type="button"
                variant={categoryId ? "ghost" : "secondary"}
                size="sm"
                aria-pressed={!categoryId}
                className="justify-start"
                onClick={() => updateFilters({ category_id: null })}
              >
                All questions
              </Button>
              {categoriesQuery.data.data.map((category) => (
                <Button
                  key={category.id}
                  type="button"
                  variant={categoryId === category.id ? "secondary" : "ghost"}
                  size="sm"
                  aria-pressed={categoryId === category.id}
                  className="justify-start"
                  onClick={() => updateFilters({ category_id: category.id })}
                >
                  {category.name}
                </Button>
              ))}
            </div>
          )}
        </aside>

        <section aria-label="Questions" aria-busy={faqsQuery.isPending}>
          {faqsQuery.isPending ? (
            <LoadingState label="Loading FAQs" />
          ) : faqsQuery.isError ? (
            <ErrorState
              message="Questions could not be loaded."
              onRetry={() => void faqsQuery.refetch()}
            />
          ) : faqsQuery.data.data.length === 0 ? (
            <EmptyState
              title="No questions found"
              description="Try another search term or select a different category."
              action={
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSearchParams(new URLSearchParams())}
                >
                  Clear filters
                </Button>
              }
            />
          ) : (
            <>
              <div className="space-y-3">
                {faqsQuery.data.data.map((faq) => (
                  <FaqAccordion key={faq.id} faq={faq} />
                ))}
              </div>
              <Pagination
                page={page}
                totalPages={faqsQuery.data.pagination.total_pages}
                onPageChange={changePage}
              />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
