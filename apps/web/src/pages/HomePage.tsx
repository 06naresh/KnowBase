import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Search } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import { ArticleCard } from "@/features/knowledge/article-card";
import { knowledgeApi } from "@/features/knowledge/api";
import { faqApi } from "@/features/faqs/api";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export function HomePage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");

  const featuredQuery = useQuery({
    queryKey: ["knowledge", "featured"],
    queryFn: () => knowledgeApi.listArticles({ featured: true, pageSize: 3 }),
  });

  const categoryQuery = useQuery({
    queryKey: ["faqs", "categories"],
    queryFn: () => faqApi.listCategories(),
  });

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const term = search.trim();
    navigate(term ? `/knowledge?search=${encodeURIComponent(term)}` : "/knowledge");
  };

  return (
    <div className="space-y-16">
      <section className="overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-blush via-card to-secondary p-8 shadow-sm sm:p-12">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-coral">
            KnowBase support
          </p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight text-burgundy sm:text-5xl">
            Find answers and get back to what matters.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground">
            Search trusted help articles, browse common questions, and reach the
            support team when you need a hand.
          </p>
          <form
            role="search"
            onSubmit={handleSearch}
            className="mt-8 flex max-w-2xl flex-col gap-3 sm:flex-row"
          >
            <label htmlFor="home-search" className="sr-only">
              Search the knowledge base
            </label>
            <Input
              id="home-search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search articles, guides, and answers"
              className="h-12 bg-card"
            />
            <Button type="submit" size="lg" className="shrink-0">
              <Search className="h-4 w-4" aria-hidden="true" />
              Search
            </Button>
          </form>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild variant="outline">
              <Link to="/knowledge">
                Browse knowledge base
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="ghost">
              <Link to="/login">Sign in to submit a ticket</Link>
            </Button>
          </div>
        </div>
      </section>

      <section aria-labelledby="featured-heading">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-coral">
              Recommended
            </p>
            <h2 id="featured-heading" className="mt-1 text-2xl font-semibold">
              Featured articles
            </h2>
          </div>
          <Link
            to="/knowledge"
            className="text-sm font-medium text-primary hover:underline"
          >
            View all articles
          </Link>
        </div>
        {featuredQuery.isPending ? (
          <LoadingState label="Loading featured articles" />
        ) : featuredQuery.isError ? (
          <ErrorState
            message="Featured articles could not be loaded."
            onRetry={() => void featuredQuery.refetch()}
          />
        ) : featuredQuery.data.data.length === 0 ? (
          <EmptyState
            title="No featured articles yet"
            description="Browse the knowledge base to see all published guidance."
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {featuredQuery.data.data.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="faq-categories-heading">
        <div className="mb-6">
          <p className="text-sm font-semibold uppercase tracking-wide text-coral">
            Quick answers
          </p>
          <h2 id="faq-categories-heading" className="mt-1 text-2xl font-semibold">
            Popular FAQ categories
          </h2>
        </div>
        {categoryQuery.isPending ? (
          <LoadingState label="Loading FAQ categories" />
        ) : categoryQuery.isError ? (
          <ErrorState
            message="FAQ categories could not be loaded."
            onRetry={() => void categoryQuery.refetch()}
          />
        ) : categoryQuery.data.data.length === 0 ? (
          <EmptyState
            title="No FAQ categories yet"
            description="Visit the FAQ page to review all published questions."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categoryQuery.data.data.map((category) => (
              <Link
                key={category.id}
                to={`/faqs?category_id=${encodeURIComponent(category.id)}`}
                className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Card className="h-full transition-shadow hover:shadow-md">
                  <CardContent className="space-y-2 p-6">
                    <Badge variant="secondary">FAQ category</Badge>
                    <h3 className="text-base font-semibold">{category.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      {category.description ?? "Browse answers in this category."}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
