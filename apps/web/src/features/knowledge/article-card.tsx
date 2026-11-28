import { Link } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ArticleSummary } from "@/types/api";

export function ArticleCard({ article }: { article: ArticleSummary }) {
  return (
    <Card className="h-full transition-shadow hover:shadow-md">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center gap-2">
          {article.category ? (
            <Badge variant="secondary">{article.category.name}</Badge>
          ) : null}
          {article.is_featured ? <Badge variant="outline">Featured</Badge> : null}
        </div>
        <CardTitle className="pt-2 text-base">
          <Link
            to={`/knowledge/${article.slug}`}
            className="rounded-sm hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {article.title}
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        <p className="line-clamp-3">
          {article.summary ?? "Open this article to read the full guidance."}
        </p>
      </CardContent>
    </Card>
  );
}
