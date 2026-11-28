import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";

import { SafeHtml } from "@/components/common/safe-html";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { knowledgeApi } from "@/features/knowledge/api";

function formatDate(value: string | null): string {
  if (!value) {
    return "Not available";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }
  return new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(date);
}

export function ArticlePage() {
  const { slug = "" } = useParams();
  const articleQuery = useQuery({
    queryKey: ["knowledge", "article", slug],
    queryFn: () => knowledgeApi.getArticle(slug),
    enabled: slug.length > 0,
  });

  return (
    <article className="mx-auto max-w-4xl">
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link to="/" className="hover:text-foreground">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link to="/knowledge" className="hover:text-foreground">
              Knowledge base
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page">Article</li>
        </ol>
      </nav>

      {articleQuery.isPending ? (
        <LoadingState label="Loading article" />
      ) : articleQuery.isError ? (
        <ErrorState
          message="This article could not be loaded."
          onRetry={() => void articleQuery.refetch()}
        />
      ) : (
        (() => {
          const article = articleQuery.data.data;
          return (
            <>
              <header className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {article.category ? (
                    <Link
                      to={`/knowledge?category_id=${encodeURIComponent(article.category.id)}`}
                    >
                      <Badge variant="secondary">{article.category.name}</Badge>
                    </Link>
                  ) : null}
                  {article.tags.map((tag) => (
                    <Badge key={tag.id} variant="outline">
                      {tag.name}
                    </Badge>
                  ))}
                </div>
                <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                  {article.title}
                </h1>
                {article.summary ? (
                  <p className="text-lg text-muted-foreground">{article.summary}</p>
                ) : null}
                <p className="text-sm text-muted-foreground">
                  Published {formatDate(article.published_at)} · By{" "}
                  {[article.author.first_name, article.author.last_name]
                    .filter(Boolean)
                    .join(" ")}
                </p>
              </header>

              <SafeHtml
                html={article.content}
                className="mt-10 space-y-4 text-sm leading-7 text-foreground [&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_blockquote]:border-l-4 [&_blockquote]:border-blush [&_blockquote]:pl-4 [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_h2]:mt-8 [&_h2]:text-2xl [&_h2]:font-semibold [&_h3]:mt-6 [&_h3]:text-xl [&_h3]:font-semibold [&_h4]:mt-5 [&_h4]:text-lg [&_h4]:font-semibold [&_li]:ml-6 [&_ol]:list-decimal [&_ul]:list-disc"
              />

              <section aria-labelledby="related-heading" className="mt-14">
                <h2 id="related-heading" className="text-xl font-semibold">
                  Related articles
                </h2>
                {article.related_articles.length === 0 ? (
                  <div className="mt-4">
                    <EmptyState
                      title="No related articles"
                      description="Browse the knowledge base to find more guidance."
                    />
                  </div>
                ) : (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {article.related_articles.map((related) => (
                      <Link
                        key={related.id}
                        to={`/knowledge/${related.slug}`}
                        className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Card className="h-full transition-shadow hover:shadow-md">
                          <CardContent className="p-5">
                            <p className="font-medium">{related.title}</p>
                            {related.summary ? (
                              <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                                {related.summary}
                              </p>
                            ) : null}
                          </CardContent>
                        </Card>
                      </Link>
                    ))}
                  </div>
                )}
              </section>
            </>
          );
        })()
      )}
    </article>
  );
}
