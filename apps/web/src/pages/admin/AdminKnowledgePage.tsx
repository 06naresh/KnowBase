import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { SafeHtml } from "@/components/common/safe-html";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { adminApi } from "@/features/admin/api";
import {
  articleSchema,
  categorySchema,
  type ArticleFormValues,
  type CategoryFormValues,
} from "@/features/admin/schemas";
import { formatDate } from "@/lib/format";
import { getApiErrorMessage } from "@/services/api-client";
import type { ArticleSummary } from "@/types/api";

const tagSchema = z.object({
  name: z.string().trim().min(1, "Tag name is required").max(50),
});

type TagFormValues = z.infer<typeof tagSchema>;

interface Confirmation {
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  action: () => Promise<void>;
}

const articleDefaults: ArticleFormValues = {
  title: "",
  summary: "",
  content: "",
  category_id: "",
  status: "DRAFT",
  is_featured: false,
};

export function AdminKnowledgePage() {
  const queryClient = useQueryClient();
  const [editingArticleId, setEditingArticleId] = useState<string | null>(null);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [actionError, setActionError] = useState("");
  const [success, setSuccess] = useState("");

  const {
    register: registerArticle,
    handleSubmit: handleArticleSubmit,
    reset: resetArticle,
    watch: watchArticle,
    formState: { errors: articleErrors, isSubmitting: articleSubmitting },
  } = useForm<ArticleFormValues>({
    resolver: zodResolver(articleSchema),
    defaultValues: articleDefaults,
  });

  const {
    register: registerCategory,
    handleSubmit: handleCategorySubmit,
    reset: resetCategory,
    formState: { errors: categoryErrors, isSubmitting: categorySubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: "", description: "" },
  });

  const {
    register: registerTag,
    handleSubmit: handleTagSubmit,
    reset: resetTag,
    formState: { errors: tagErrors, isSubmitting: tagSubmitting },
  } = useForm<TagFormValues>({
    resolver: zodResolver(tagSchema),
    defaultValues: { name: "" },
  });

  const categoriesQuery = useQuery({
    queryKey: ["admin", "knowledge-categories"],
    queryFn: () => adminApi.listArticleCategories(),
  });

  const tagsQuery = useQuery({
    queryKey: ["admin", "knowledge-tags"],
    queryFn: () => adminApi.listTags(),
  });

  const articlesQuery = useQuery({
    queryKey: ["admin", "articles"],
    queryFn: () => adminApi.listArticles(),
  });

  const invalidateKnowledge = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin", "knowledge-categories"] }),
      queryClient.invalidateQueries({ queryKey: ["admin", "knowledge-tags"] }),
      queryClient.invalidateQueries({ queryKey: ["admin", "articles"] }),
    ]);
  };

  const articleSaveMutation = useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string | null;
      input: Parameters<typeof adminApi.createArticle>[0];
    }) =>
      id
        ? adminApi.updateArticle(id, input)
        : adminApi.createArticle(input),
    onSuccess: invalidateKnowledge,
  });

  const articleStatusMutation = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: "DRAFT" | "PUBLISHED";
    }) => adminApi.updateArticle(id, { status }),
    onSuccess: invalidateKnowledge,
  });

  const articleDeleteMutation = useMutation({
    mutationFn: (articleId: string) => adminApi.deleteArticle(articleId),
    onSuccess: invalidateKnowledge,
  });

  const articleDetailMutation = useMutation({
    mutationFn: (slug: string) => adminApi.getArticle(slug),
  });

  const categoryMutation = useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string | null;
      input: { name: string; description?: string };
    }) =>
      id
        ? adminApi.updateKnowledgeCategory(id, input)
        : adminApi.createKnowledgeCategory(input),
    onSuccess: invalidateKnowledge,
  });

  const categoryDeactivateMutation = useMutation({
    mutationFn: (categoryId: string) =>
      adminApi.deactivateKnowledgeCategory(categoryId),
    onSuccess: invalidateKnowledge,
  });

  const tagMutation = useMutation({
    mutationFn: (name: string) => adminApi.createTag(name),
    onSuccess: invalidateKnowledge,
  });

  const tagDeleteMutation = useMutation({
    mutationFn: (tagId: string) => adminApi.deleteTag(tagId),
    onSuccess: invalidateKnowledge,
  });

  const runAction = async (action: () => Promise<unknown>, message: string) => {
    setActionError("");
    setSuccess("");
    try {
      await action();
      setSuccess(message);
    } catch (mutationError) {
      setActionError(
        getApiErrorMessage(mutationError, "The requested change could not be completed."),
      );
    }
  };

  const onArticleSubmit = async (values: ArticleFormValues) => {
    const input = {
      title: values.title,
      summary: values.summary?.trim() || undefined,
      content: values.content,
      category_id: values.category_id || undefined,
      status: values.status,
      is_featured: values.is_featured ?? false,
    };

    await runAction(async () => {
      await articleSaveMutation.mutateAsync({ id: editingArticleId, input });
      resetArticle(articleDefaults);
      setEditingArticleId(null);
    }, editingArticleId ? "Article saved." : "Article created.");
  };

  const onCategorySubmit = async (values: CategoryFormValues) => {
    await runAction(async () => {
      await categoryMutation.mutateAsync({
        id: editingCategoryId,
        input: {
          name: values.name,
          description: values.description?.trim() || undefined,
        },
      });
      resetCategory({ name: "", description: "" });
      setEditingCategoryId(null);
    }, editingCategoryId ? "Knowledge category updated." : "Knowledge category created.");
  };

  const onTagSubmit = async (values: TagFormValues) => {
    await runAction(async () => {
      await tagMutation.mutateAsync(values.name);
      resetTag({ name: "" });
    }, "Tag created.");
  };

  const editArticle = (article: ArticleSummary) => {
    setActionError("");
    articleDetailMutation.mutate(article.slug, {
      onSuccess: (response) => {
        setEditingArticleId(response.data.id);
        resetArticle({
          title: response.data.title,
          summary: response.data.summary ?? "",
          content: response.data.content,
          category_id: response.data.category?.id ?? "",
          status: ["DRAFT", "PUBLISHED", "ARCHIVED"].includes(response.data.status)
            ? (response.data.status as ArticleFormValues["status"])
            : "DRAFT",
          is_featured: response.data.is_featured,
        });
      },
      onError: (mutationError) => {
        setActionError(
          getApiErrorMessage(mutationError, "The article could not be loaded."),
        );
      },
    });
  };

  const publishArticle = (article: ArticleSummary) => {
    void runAction(
      () => articleStatusMutation.mutateAsync({ id: article.id, status: "PUBLISHED" }),
      "Article published.",
    );
  };

  const requestUnpublish = (article: ArticleSummary) => {
    setConfirmation({
      title: "Unpublish article?",
      description: `${article.title} will no longer appear in the public knowledge base.`,
      confirmLabel: "Unpublish article",
      destructive: true,
      action: async () => {
        await runAction(
          () => articleStatusMutation.mutateAsync({ id: article.id, status: "DRAFT" }),
          "Article unpublished.",
        );
      },
    });
  };

  const requestArticleDelete = (article: ArticleSummary) => {
    setConfirmation({
      title: "Delete article?",
      description: `${article.title} will be permanently deleted.`,
      confirmLabel: "Delete article",
      destructive: true,
      action: async () => {
        await runAction(
          () => articleDeleteMutation.mutateAsync(article.id),
          "Article deleted.",
        );
      },
    });
  };

  const requestCategoryDeactivation = (category: {
    id: string;
    name: string;
  }) => {
    setConfirmation({
      title: "Deactivate knowledge category?",
      description: `${category.name} will no longer be available for new articles.`,
      confirmLabel: "Deactivate category",
      destructive: true,
      action: async () => {
        await runAction(
          () => categoryDeactivateMutation.mutateAsync(category.id),
          "Knowledge category deactivated.",
        );
      },
    });
  };

  const requestTagDelete = (tag: { id: string; name: string }) => {
    setConfirmation({
      title: "Delete tag?",
      description: `The ${tag.name} tag will be removed.`,
      confirmLabel: "Delete tag",
      destructive: true,
      action: async () => {
        await runAction(
          () => tagDeleteMutation.mutateAsync(tag.id),
          "Tag deleted.",
        );
      },
    });
  };

  const previewTitle = watchArticle("title");
  const previewContent = watchArticle("content") ?? "";
  const publishedCount = articlesQuery.data?.data.length ?? 0;

  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-coral">
          Administration
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          Knowledge management
        </h1>
        <p className="mt-3 text-muted-foreground">
          Manage article content, knowledge categories, and tags.
        </p>
      </header>

      <Card className="border-blush bg-blush/20 p-5">
        <h2 className="text-sm font-semibold text-burgundy dark:text-foreground">
          Published-content limitation
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The current public article list returns published articles only. Draft and
          archived articles are not listed here; this page does not add an
          undocumented administrative list endpoint.
        </p>
      </Card>

      {actionError ? <ErrorState message={actionError} /> : null}
      {success ? (
        <p role="status" className="rounded-md bg-secondary px-4 py-3 text-sm">
          {success}
        </p>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="space-y-5 p-6">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">
              {editingArticleId ? "Edit article" : "Create article"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Content is previewed with sanitized HTML before saving.
            </p>
          </div>

          {articleDetailMutation.isPending ? (
            <LoadingState label="Loading article" />
          ) : null}

          <form
            onSubmit={handleArticleSubmit(onArticleSubmit)}
            className="space-y-4"
            noValidate
          >
            <div className="space-y-2">
              <Label htmlFor="admin-article-title">Title</Label>
              <Input
                id="admin-article-title"
                aria-invalid={Boolean(articleErrors.title)}
                {...registerArticle("title")}
              />
              {articleErrors.title?.message ? (
                <p role="alert" className="text-sm text-destructive">
                  {articleErrors.title.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="admin-article-summary">Summary</Label>
              <Textarea
                id="admin-article-summary"
                aria-invalid={Boolean(articleErrors.summary)}
                {...registerArticle("summary")}
              />
              {articleErrors.summary?.message ? (
                <p role="alert" className="text-sm text-destructive">
                  {articleErrors.summary.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="admin-article-content">Content</Label>
              <Textarea
                id="admin-article-content"
                className="min-h-48"
                aria-invalid={Boolean(articleErrors.content)}
                {...registerArticle("content")}
              />
              {articleErrors.content?.message ? (
                <p role="alert" className="text-sm text-destructive">
                  {articleErrors.content.message}
                </p>
              ) : null}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="admin-article-category">Category</Label>
                <Select
                  id="admin-article-category"
                  {...registerArticle("category_id")}
                >
                  <option value="">No category</option>
                  {categoriesQuery.data?.data.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="admin-article-status">Status</Label>
                <Select
                  id="admin-article-status"
                  {...registerArticle("status")}
                >
                  <option value="DRAFT">Draft</option>
                  <option value="PUBLISHED">Published</option>
                  <option value="ARCHIVED">Archived</option>
                </Select>
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" {...registerArticle("is_featured")} />
              Feature this article
            </label>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={articleSubmitting || articleSaveMutation.isPending}>
                {articleSubmitting || articleSaveMutation.isPending
                  ? "Saving"
                  : editingArticleId
                    ? "Save article"
                    : "Create article"}
              </Button>
              {editingArticleId ? (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setEditingArticleId(null);
                    resetArticle(articleDefaults);
                  }}
                >
                  Cancel edit
                </Button>
              ) : null}
            </div>
          </form>
        </Card>

        <Card className="p-6">
          <h2 className="text-xl font-semibold tracking-tight">Article preview</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Rendered from the current form values using the shared sanitizer.
          </p>
          <div className="mt-5 rounded-lg border border-border bg-card p-5">
            <h3 className="text-lg font-semibold">
              {previewTitle || "Untitled article"}
            </h3>
            {previewContent ? (
              <SafeHtml html={previewContent} className="mt-3 space-y-3 text-sm" />
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">
                Add content to see a preview.
              </p>
            )}
          </div>
        </Card>
      </div>

      <section aria-label="Published articles" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-2xl font-semibold tracking-tight">Published articles</h2>
          <p className="text-sm text-muted-foreground">
            {publishedCount} listed by the current public endpoint
          </p>
        </div>
        {articlesQuery.isPending ? (
          <LoadingState label="Loading articles" />
        ) : articlesQuery.isError ? (
          <ErrorState
            message="Articles could not be loaded."
            onRetry={() => void articlesQuery.refetch()}
          />
        ) : publishedCount === 0 ? (
          <EmptyState
            title="No published articles"
            description="Published articles will appear here. Drafts are not returned by this endpoint."
          />
        ) : (
          <div className="space-y-4">
            {articlesQuery.data.data.map((article) => (
              <Card key={article.id} className="space-y-3 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold">{article.title}</h3>
                    <p className="text-xs text-muted-foreground">
                      /{article.slug} · Updated {formatDate(article.updated_at)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="secondary">{article.status}</Badge>
                    {article.is_featured ? <Badge>Featured</Badge> : null}
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">
                  {article.summary ?? "No summary provided."}
                </p>
                <p className="text-xs text-muted-foreground">
                  Category: {article.category?.name ?? "Uncategorized"} · Tags:{" "}
                  {article.tags.length > 0
                    ? article.tags.map((tag) => tag.name).join(", ")
                    : "None"}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" onClick={() => editArticle(article)}>
                    Edit
                  </Button>
                  {article.status !== "PUBLISHED" ? (
                    <Button type="button" onClick={() => publishArticle(article)}>
                      Publish
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => requestUnpublish(article)}
                    >
                      Unpublish
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => requestArticleDelete(article)}
                  >
                    Delete
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-5 p-6">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">
              {editingCategoryId ? "Edit knowledge category" : "Create knowledge category"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Categories organize articles in the public knowledge base.
            </p>
          </div>
          <form onSubmit={handleCategorySubmit(onCategorySubmit)} className="space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="admin-knowledge-category-name">Name</Label>
              <Input
                id="admin-knowledge-category-name"
                aria-invalid={Boolean(categoryErrors.name)}
                {...registerCategory("name")}
              />
              {categoryErrors.name?.message ? (
                <p role="alert" className="text-sm text-destructive">
                  {categoryErrors.name.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="admin-knowledge-category-description">Description</Label>
              <Textarea
                id="admin-knowledge-category-description"
                {...registerCategory("description")}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={categorySubmitting || categoryMutation.isPending}>
                {categorySubmitting || categoryMutation.isPending
                  ? "Saving"
                  : editingCategoryId
                    ? "Save category"
                    : "Create category"}
              </Button>
              {editingCategoryId ? (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setEditingCategoryId(null);
                    resetCategory({ name: "", description: "" });
                  }}
                >
                  Cancel edit
                </Button>
              ) : null}
            </div>
          </form>

          <div className="border-t border-border pt-5">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Categories
            </h3>
            {categoriesQuery.isPending ? (
              <LoadingState label="Loading knowledge categories" />
            ) : (categoriesQuery.data?.data.length ?? 0) === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">No categories yet.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {categoriesQuery.data?.data.map((category) => (
                  <li
                    key={category.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3"
                  >
                    <div>
                      <p className="text-sm font-medium">{category.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {category.is_active ? "Active" : "Inactive"}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingCategoryId(category.id);
                          resetCategory({
                            name: category.name,
                            description: category.description ?? "",
                          });
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={!category.is_active}
                        onClick={() => requestCategoryDeactivation(category)}
                      >
                        Deactivate
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>

        <Card className="space-y-5 p-6">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Tags</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Add or remove tags used to organize knowledge content.
            </p>
          </div>
          <form onSubmit={handleTagSubmit(onTagSubmit)} className="flex flex-col gap-3 sm:flex-row" noValidate>
            <div className="flex-1 space-y-2">
              <Label htmlFor="admin-tag-name" className="sr-only">Tag name</Label>
              <Input
                id="admin-tag-name"
                placeholder="Tag name"
                aria-invalid={Boolean(tagErrors.name)}
                {...registerTag("name")}
              />
              {tagErrors.name?.message ? (
                <p role="alert" className="text-sm text-destructive">
                  {tagErrors.name.message}
                </p>
              ) : null}
            </div>
            <Button type="submit" disabled={tagSubmitting || tagMutation.isPending}>
              {tagSubmitting || tagMutation.isPending ? "Adding" : "Add tag"}
            </Button>
          </form>
          {tagsQuery.isPending ? (
            <LoadingState label="Loading tags" />
          ) : (tagsQuery.data?.data.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground">No tags yet.</p>
          ) : (
            <ul className="space-y-2">
              {tagsQuery.data?.data.map((tag) => (
                <li
                  key={tag.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3"
                >
                  <span className="text-sm font-medium">{tag.name}</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => requestTagDelete(tag)}
                  >
                    Delete tag
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {confirmation ? (
        <ConfirmDialog
          title={confirmation.title}
          description={confirmation.description}
          confirmLabel={confirmation.confirmLabel}
          destructive={confirmation.destructive}
          onCancel={() => setConfirmation(null)}
          onConfirm={() => {
            const action = confirmation.action;
            setConfirmation(null);
            void action();
          }}
        />
      ) : null}
    </div>
  );
}
