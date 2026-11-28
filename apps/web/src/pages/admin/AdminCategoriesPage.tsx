import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { adminApi } from "@/features/admin/api";
import {
  categorySchema,
  type CategoryFormValues,
} from "@/features/admin/schemas";
import { ticketsApi } from "@/features/tickets/api";
import { getApiErrorMessage } from "@/services/api-client";
import type { TicketCategoryBrief } from "@/types/api";

export function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deactivating, setDeactivating] = useState<TicketCategoryBrief | null>(
    null,
  );
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: "", description: "" },
  });

  const categoriesQuery = useQuery({
    queryKey: ["admin", "ticket-categories"],
    queryFn: () => ticketsApi.listCategories(),
  });

  const invalidateCategories = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin", "ticket-categories"] }),
      queryClient.invalidateQueries({ queryKey: ["admin", "tickets"] }),
    ]);
  };

  const detailMutation = useMutation({
    mutationFn: adminApi.getCategory,
  });

  const saveMutation = useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string | null;
      input: { name: string; description?: string };
    }) =>
      id
        ? adminApi.updateCategory(id, input)
        : adminApi.createCategory(input),
    onSuccess: invalidateCategories,
  });

  const deactivateMutation = useMutation({
    mutationFn: (categoryId: string) => adminApi.deactivateCategory(categoryId),
    onSuccess: invalidateCategories,
  });

  const onSubmit = async (values: CategoryFormValues) => {
    setError("");
    setSuccess("");
    try {
      const input = {
        name: values.name,
        description: values.description?.trim() || undefined,
      };
      await saveMutation.mutateAsync({ id: editingId, input });
      reset({ name: "", description: "" });
      setEditingId(null);
      setSuccess(editingId ? "Category updated." : "Category created.");
    } catch (mutationError) {
      setError(getApiErrorMessage(mutationError, "The category could not be saved."));
    }
  };

  const beginEdit = (category: {
    id: string;
    name: string;
    description?: string | null;
  }) => {
    setError("");
    setSuccess("");
    detailMutation.mutate(category.id, {
      onSuccess: (response) => {
        setEditingId(response.data.id);
        reset({
          name: response.data.name,
          description: response.data.description ?? "",
        });
      },
      onError: (mutationError) => {
        setError(
          getApiErrorMessage(mutationError, "The category details could not be loaded."),
        );
      },
    });
  };

  const confirmDeactivation = async () => {
    if (!deactivating) {
      return;
    }
    setError("");
    setSuccess("");
    try {
      await deactivateMutation.mutateAsync(deactivating.id);
      setSuccess(`${deactivating.name} was deactivated.`);
      setDeactivating(null);
    } catch (mutationError) {
      setError(
        getApiErrorMessage(mutationError, "The category could not be deactivated."),
      );
    }
  };

  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-coral">
          Administration
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          Ticket categories
        </h1>
        <p className="mt-3 text-muted-foreground">
          Create, update, and deactivate the categories available for support tickets.
        </p>
      </header>

      {error ? <ErrorState message={error} /> : null}
      {success ? (
        <p role="status" className="rounded-md bg-secondary px-4 py-3 text-sm">
          {success}
        </p>
      ) : null}

      <Card className="p-6">
        <h2 className="text-xl font-semibold tracking-tight">
          {editingId ? "Edit ticket category" : "Create ticket category"}
        </h2>
        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="admin-category-name">Name</Label>
            <Input
              id="admin-category-name"
              aria-invalid={Boolean(errors.name)}
              {...register("name")}
            />
            {errors.name?.message ? (
              <p role="alert" className="text-sm text-destructive">
                {errors.name.message}
              </p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="admin-category-description">Description</Label>
            <Textarea
              id="admin-category-description"
              aria-invalid={Boolean(errors.description)}
              {...register("description")}
            />
            {errors.description?.message ? (
              <p role="alert" className="text-sm text-destructive">
                {errors.description.message}
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={isSubmitting || saveMutation.isPending}>
              {isSubmitting || saveMutation.isPending
                ? "Saving"
                : editingId
                  ? "Save category"
                  : "Create category"}
            </Button>
            {editingId ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setEditingId(null);
                  reset({ name: "", description: "" });
                }}
              >
                Cancel edit
              </Button>
            ) : null}
          </div>
        </form>
      </Card>

      <section aria-label="Ticket category list">
        {categoriesQuery.isPending ? (
          <LoadingState label="Loading ticket categories" />
        ) : categoriesQuery.isError ? (
          <ErrorState
            message="Ticket categories could not be loaded."
            onRetry={() => void categoriesQuery.refetch()}
          />
        ) : categoriesQuery.data.data.length === 0 ? (
          <EmptyState
            title="No ticket categories"
            description="Create the first category to organize incoming support requests."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {categoriesQuery.data.data.map((category) => (
              <Card key={category.id} className="space-y-3 p-5">
                <div>
                  <h2 className="text-lg font-semibold">{category.name}</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Use edit to review the current description and status.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" onClick={() => beginEdit(category)}>
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setDeactivating(category)}
                  >
                    Deactivate
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {deactivating ? (
        <ConfirmDialog
          title="Deactivate ticket category?"
          description={`Deactivate ${deactivating.name}? Existing tickets remain, but this category will not be available for new tickets.`}
          confirmLabel="Deactivate category"
          destructive
          busy={deactivateMutation.isPending}
          onCancel={() => setDeactivating(null)}
          onConfirm={() => void confirmDeactivation()}
        />
      ) : null}
    </div>
  );
}
