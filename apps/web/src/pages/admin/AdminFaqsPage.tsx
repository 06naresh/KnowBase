import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, useState } from "react";
import { useForm, type Resolver } from "react-hook-form";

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
  categorySchema,
  faqSchema,
  type CategoryFormValues,
  type FaqFormValues,
} from "@/features/admin/schemas";
import { formatDate } from "@/lib/format";
import { getApiErrorMessage } from "@/services/api-client";
import type { FaqCategory, FaqItem } from "@/types/api";

interface Confirmation {
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  action: () => Promise<void>;
}

const faqDefaults: FaqFormValues = {
  question: "",
  answer: "",
  category_id: "",
  display_order: 0,
  is_published: false,
};

export function AdminFaqsPage() {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [actionError, setActionError] = useState("");
  const [success, setSuccess] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FaqFormValues>({
    // faqSchema coerces display_order from the number input; RHF's resolver
    // generic expects the coerced output type.
    resolver: zodResolver(faqSchema) as unknown as Resolver<FaqFormValues>,
    defaultValues: faqDefaults,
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

  const categoriesQuery = useQuery({
    queryKey: ["admin", "faq-categories"],
    queryFn: () => adminApi.listFaqCategories(),
  });

  const faqsQuery = useQuery({
    queryKey: ["admin", "faqs"],
    queryFn: () => adminApi.listFaqs(),
  });

  const faqs = useMemo(
    () =>
      [...(faqsQuery.data?.data ?? [])].sort(
        (left, right) => left.display_order - right.display_order,
      ),
    [faqsQuery.data],
  );

  const invalidateFaqs = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin", "faqs"] }),
      queryClient.invalidateQueries({ queryKey: ["admin", "faq-categories"] }),
    ]);
  };

  const saveMutation = useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string | null;
      input: Parameters<typeof adminApi.createFaq>[0];
    }) => (id ? adminApi.updateFaq(id, input) : adminApi.createFaq(input)),
    onSuccess: invalidateFaqs,
  });

  const visibilityMutation = useMutation({
    mutationFn: ({ id, isPublished }: { id: string; isPublished: boolean }) =>
      adminApi.updateFaq(id, { is_published: isPublished }),
    onSuccess: invalidateFaqs,
  });

  const orderMutation = useMutation({
    mutationFn: ({ id, displayOrder }: { id: string; displayOrder: number }) =>
      adminApi.updateFaq(id, { display_order: displayOrder }),
    onSuccess: invalidateFaqs,
  });

  const deleteMutation = useMutation({
    mutationFn: (faqId: string) => adminApi.deleteFaq(faqId),
    onSuccess: invalidateFaqs,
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
        ? adminApi.updateFaqCategory(id, input)
        : adminApi.createFaqCategory(input),
    onSuccess: invalidateFaqs,
  });

  const categoryDeactivateMutation = useMutation({
    mutationFn: (categoryId: string) => adminApi.deactivateFaqCategory(categoryId),
    onSuccess: invalidateFaqs,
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

  const onSubmit = async (values: FaqFormValues) => {
    const input = {
      question: values.question,
      answer: values.answer,
      category_id: values.category_id || undefined,
      display_order: Number(values.display_order),
      is_published: Boolean(values.is_published),
    };

    await runAction(async () => {
      await saveMutation.mutateAsync({ id: editingId, input });
      reset(faqDefaults);
      setEditingId(null);
    }, editingId ? "FAQ updated." : "FAQ created.");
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
    }, editingCategoryId ? "FAQ category updated." : "FAQ category created.");
  };

  const editFaq = (faq: FaqItem) => {
    setActionError("");
    setEditingId(faq.id);
    reset({
      question: faq.question,
      answer: faq.answer,
      category_id: faq.category?.id ?? "",
      display_order: faq.display_order,
      is_published: faq.is_published,
    });
  };

  const requestVisibilityChange = (faq: FaqItem, isPublished: boolean) => {
    setConfirmation({
      title: isPublished ? "Publish FAQ?" : "Unpublish FAQ?",
      description: isPublished
        ? `${faq.question} will become visible in the public FAQ list.`
        : `${faq.question} will no longer be visible in the public FAQ list.`,
      confirmLabel: isPublished ? "Publish FAQ" : "Unpublish FAQ",
      destructive: !isPublished,
      action: async () => {
        await runAction(
          () => visibilityMutation.mutateAsync({ id: faq.id, isPublished }),
          isPublished ? "FAQ published." : "FAQ unpublished.",
        );
      },
    });
  };

  const requestOrderChange = (faq: FaqItem, direction: "up" | "down") => {
    const nextOrder =
      direction === "up"
        ? Math.max(0, faq.display_order - 1)
        : faq.display_order + 1;
    setConfirmation({
      title: direction === "up" ? "Move FAQ up?" : "Move FAQ down?",
      description: `Change the display order of ${faq.question} from ${faq.display_order} to ${nextOrder}.`,
      confirmLabel: direction === "up" ? "Move up" : "Move down",
      action: async () => {
        await runAction(
          () => orderMutation.mutateAsync({ id: faq.id, displayOrder: nextOrder }),
          "FAQ order updated.",
        );
      },
    });
  };

  const requestDelete = (faq: FaqItem) => {
    setConfirmation({
      title: "Delete FAQ?",
      description: `${faq.question} will be permanently deleted.`,
      confirmLabel: "Delete FAQ",
      destructive: true,
      action: async () => {
        await runAction(() => deleteMutation.mutateAsync(faq.id), "FAQ deleted.");
      },
    });
  };

  const requestCategoryDeactivation = (category: FaqCategory) => {
    setConfirmation({
      title: "Deactivate FAQ category?",
      description: `${category.name} will no longer be available for new FAQs.`,
      confirmLabel: "Deactivate category",
      destructive: true,
      action: async () => {
        await runAction(
          () => categoryDeactivateMutation.mutateAsync(category.id),
          "FAQ category deactivated.",
        );
      },
    });
  };

  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-coral">
          Administration
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          FAQ management
        </h1>
        <p className="mt-3 text-muted-foreground">
          Create FAQs, assign categories, control ordering, and manage visibility.
        </p>
      </header>

      <Card className="border-blush bg-blush/20 p-5">
        <h2 className="text-sm font-semibold text-burgundy dark:text-foreground">
          Published-content limitation
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The current public FAQ list returns published FAQs only. Unpublished FAQs
          are not listed here; this page does not add an undocumented administrative
          list endpoint.
        </p>
      </Card>

      {actionError ? <ErrorState message={actionError} /> : null}
      {success ? (
        <p role="status" className="rounded-md bg-secondary px-4 py-3 text-sm">
          {success}
        </p>
      ) : null}

      <Card className="p-6">
        <h2 className="text-xl font-semibold tracking-tight">
          {editingId ? "Edit FAQ" : "Create FAQ"}
        </h2>
        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="admin-faq-question">Question</Label>
            <Input
              id="admin-faq-question"
              aria-invalid={Boolean(errors.question)}
              {...register("question")}
            />
            {errors.question?.message ? (
              <p role="alert" className="text-sm text-destructive">
                {errors.question.message}
              </p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="admin-faq-answer">Answer</Label>
            <Textarea
              id="admin-faq-answer"
              aria-invalid={Boolean(errors.answer)}
              {...register("answer")}
            />
            {errors.answer?.message ? (
              <p role="alert" className="text-sm text-destructive">
                {errors.answer.message}
              </p>
            ) : null}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="admin-faq-category">Category</Label>
              <Select id="admin-faq-category" {...register("category_id")}>
                <option value="">No category</option>
                {categoriesQuery.data?.data.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="admin-faq-order">Display order</Label>
              <Input
                id="admin-faq-order"
                type="number"
                min="0"
                aria-invalid={Boolean(errors.display_order)}
                {...register("display_order")}
              />
              {errors.display_order?.message ? (
                <p role="alert" className="text-sm text-destructive">
                  {errors.display_order.message}
                </p>
              ) : null}
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" {...register("is_published")} />
            Publish this FAQ immediately
          </label>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={isSubmitting || saveMutation.isPending}>
              {isSubmitting || saveMutation.isPending
                ? "Saving"
                : editingId
                  ? "Save FAQ"
                  : "Create FAQ"}
            </Button>
            {editingId ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setEditingId(null);
                  reset(faqDefaults);
                }}
              >
                Cancel edit
              </Button>
            ) : null}
          </div>
        </form>
      </Card>

      <section aria-label="FAQ list" className="space-y-4">
        <h2 className="text-2xl font-semibold tracking-tight"> FAQs</h2>
        {faqsQuery.isPending ? (
          <LoadingState label="Loading FAQs" />
        ) : faqsQuery.isError ? (
          <ErrorState
            message="FAQs could not be loaded."
            onRetry={() => void faqsQuery.refetch()}
          />
        ) : faqs.length === 0 ? (
          <EmptyState
            title="No published FAQs"
            description="Published FAQs will appear here. Unpublished FAQs are not returned by this endpoint."
          />
        ) : (
          <div className="space-y-4">
            {faqs.map((faq) => (
              <Card key={faq.id} className="space-y-3 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold">{faq.question}</h3>
                    <p className="text-xs text-muted-foreground">
                      Order {faq.display_order} · Updated {formatDate(faq.updated_at)}
                    </p>
                  </div>
                  <Badge variant={faq.is_published ? "secondary" : "outline"}>
                    {faq.is_published ? "Published" : "Unpublished"}
                  </Badge>
                </div>
                <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                  {faq.answer}
                </p>
                <p className="text-xs text-muted-foreground">
                  Category: {faq.category?.name ?? "Uncategorized"}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" onClick={() => editFaq(faq)}>
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={faq.display_order === 0}
                    onClick={() => requestOrderChange(faq, "up")}
                  >
                    Move up
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => requestOrderChange(faq, "down")}
                  >
                    Move down
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => requestVisibilityChange(faq, !faq.is_published)}
                  >
                    {faq.is_published ? "Unpublish" : "Publish"}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => requestDelete(faq)}
                  >
                    Delete
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <Card className="space-y-5 p-6">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">FAQ categories</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Create, rename, or deactivate categories used by FAQs.
          </p>
        </div>
        <form
          onSubmit={handleCategorySubmit(onCategorySubmit)}
          className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
          noValidate
        >
          <div className="space-y-2">
            <Label htmlFor="admin-faq-category-name">Name</Label>
            <Input
              id="admin-faq-category-name"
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
            <Label htmlFor="admin-faq-category-description">Description</Label>
            <Input
              id="admin-faq-category-description"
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
        {categoriesQuery.isPending ? (
          <LoadingState label="Loading FAQ categories" />
        ) : (categoriesQuery.data?.data.length ?? 0) === 0 ? (
          <p className="text-sm text-muted-foreground">No FAQ categories yet.</p>
        ) : (
          <ul className="space-y-2">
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
              </li>
            ))}
          </ul>
        )}
      </Card>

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
