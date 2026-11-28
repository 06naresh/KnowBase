import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";

import { Pagination } from "@/components/common/pagination";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArticleCard } from "@/features/knowledge/article-card";
import { knowledgeApi, type ArticleQuery } from "@/features/knowledge/api";

function ArticleResults({
  params,
  page,
}: {
  params: ArticleQuery;
  page: number;
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const articlesQuery = useQuery({
    queryKey: ["knowledge", "articles", params],
    queryFn: () => knowledgeApi.listArticles(params),
  });

  const changePage = (nextPage: number) => {
    const next = new URLSearchParams(searchParams);
    next.set("page", String(nextPage));
    setSearchParams(next);
  };

  return (
    <section aria-label="Articles" aria-busy={articlesQuery.isPending}>
      {articlesQuery.isPending ? (
        <LoadingState label="Loading articles" />
      ) : articlesQuery.isError ? (
        <ErrorState
          message="Articles could not be loaded."
          onRetry={() => void articlesQuery.refetch()}
        />
      ) : articlesQuery.data.data.length === 0 ? (
        <EmptyState
          title="No articles found"
          description="Try a different search term or choose another category."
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
          <p className="mb-5 text-sm text-muted-foreground">
            {articlesQuery.data.pagination.total_items} published article
            {articlesQuery.data.pagination.total_items === 1 ? "" : "s"}
          </p>
          <div className="grid gap-5 md:grid-cols-2">
            {articlesQuery.data.data.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
          <Pagination
            page={page}
            totalPages={articlesQuery.data.pagination.total_pages}
            onPageChange={changePage}
          />
        </>
      )}
    </section>
  );
}

function CategoryFilters({
  categories,
  searchParams,
  setSearchParams,
}: {
  categories: Array<{ id: string; name: string }>;
  searchParams: URLSearchParams;
  setSearchParams: (params: URLSearchParams) => void;
}) {
  const selectedId = searchParams.get("category_id") ?? "";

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

  return (
    <div className="flex flex-wrap gap-2 lg:flex-col">
      <Button
        type="button"
        variant={selectedId ? "ghost" : "secondary"}
        size="sm"
        aria-pressed={!selectedId}
        className="justify-start"
        onClick={() => updateFilters({ category_id: null })}
      >
        All articles
      </Button>
      {categories.map((category) => (
        <Button
          key={category.id}
          type="button"
          variant={selectedId === category.id ? "secondary" : "ghost"}
          size="sm"
          aria-pressed={selectedId === category.id}
          className="justify-start"
          onClick={() => updateFilters({ category_id: category.id })}
        >
          {category.name}
        </Button>
      ))}
    </div>
  );
}

export function KnowledgePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState(searchParams.get("search") ?? "");
  const search = searchParams.get("search") ?? "";
  const categoryId = searchParams.get("category_id") ?? "";
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);

  const categoriesQuery = useQuery({
    queryKey: ["knowledge", "categories"],
    queryFn: () => knowledgeApi.listCategories(),
  });

  const articleParams = useMemo<ArticleQuery>(
    () => ({
      search,
      categoryId,
      page,
      pageSize: 12,
    }),
    [search, categoryId, page],
  );

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = new URLSearchParams(searchParams);
    const trimmed = searchInput.trim();
    if (trimmed) {
      next.set("search", trimmed);
    } else {
      next.delete("search");
    }
    next.delete("page");
    setSearchParams(next);
  };

  return (
    <div className="space-y-10">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-coral">
          Help center
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          Knowledge base
        </h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Browse published guides and answers written by the KnowBase support team.
        </p>
      </header>

      <form role="search" onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="knowledge-search" className="sr-only">
          Search knowledge articles
        </label>
        <Input
          id="knowledge-search"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="Search articles"
        />
        <Button type="submit" className="shrink-0">
          <Search className="h-4 w-4" aria-hidden="true" />
          Search
        </Button>
      </form>

      <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
        <aside aria-label="Knowledge categories">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Categories
          </h2>
          {categoriesQuery.isPending ? (
            <LoadingState label="Loading categories" />
          ) : categoriesQuery.isError ? (
            <ErrorState message="Categories could not be loaded." />
          ) : (
            <CategoryFilters
              categories={categoriesQuery.data.data}
              searchParams={searchParams}
              setSearchParams={setSearchParams}
            />
          )}
        </aside>

        <ArticleResults params={articleParams} page={page} />
      </div>
    </div>
  );
}
