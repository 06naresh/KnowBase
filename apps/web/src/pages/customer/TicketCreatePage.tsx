import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";

import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { invalidateNotificationQueries } from "@/features/notifications/query-keys";
import { ticketsApi } from "@/features/tickets/api";
import {
  createTicketSchema,
  type CreateTicketFormValues,
} from "@/features/tickets/schemas";
import { getApiErrorMessage } from "@/services/api-client";

export function TicketCreatePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const categoriesQuery = useQuery({
    queryKey: ["customer", "ticket-categories"],
    queryFn: () => ticketsApi.listCategories(),
  });

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateTicketFormValues>({
    resolver: zodResolver(createTicketSchema),
    defaultValues: {
      subject: "",
      description: "",
      category_id: "",
      priority: "MEDIUM",
    },
  });

  const mutation = useMutation({
    mutationFn: (values: CreateTicketFormValues) =>
      ticketsApi.create({
        subject: values.subject,
        description: values.description,
        category_id: values.category_id,
        priority: values.priority,
      }),
    onSuccess: async (response) => {
      await queryClient.invalidateQueries({ queryKey: ["customer", "tickets"] });
      await queryClient.invalidateQueries({ queryKey: ["customer", "dashboard"] });
      await invalidateNotificationQueries(queryClient);
      navigate(`/customer/tickets/${response.data.id}`);
    },
  });

  const onSubmit = async (values: CreateTicketFormValues) => {
    try {
      await mutation.mutateAsync(values);
    } catch (error) {
      setError("root", {
        message: getApiErrorMessage(error, "Your ticket could not be created."),
      });
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-coral">
          Support request
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          Create a ticket
        </h1>
        <p className="mt-3 text-muted-foreground">
          Tell us what you need help with. You can add attachments after the ticket is created.
        </p>
      </header>

      <Card className="p-6">
        {mutation.isError && !errors.root ? (
          <div className="mb-5">
            <ErrorState message="Your ticket could not be created." />
          </div>
        ) : null}
        {errors.root?.message ? (
          <div className="mb-5">
            <ErrorState message={errors.root.message} />
          </div>
        ) : null}

        {categoriesQuery.isPending ? (
          <LoadingState label="Loading categories" />
        ) : categoriesQuery.isError ? (
          <ErrorState
            message="Categories could not be loaded. Please try again."
            onRetry={() => void categoriesQuery.refetch()}
          />
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            <div className="space-y-2">
              <Label htmlFor="ticket-subject">Subject</Label>
              <Input
                id="ticket-subject"
                placeholder="Briefly describe your request"
                aria-invalid={Boolean(errors.subject)}
                aria-describedby={errors.subject ? "ticket-subject-error" : undefined}
                {...register("subject")}
              />
              {errors.subject?.message ? (
                <p id="ticket-subject-error" role="alert" className="text-sm text-destructive">
                  {errors.subject.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="ticket-description">Description</Label>
              <Textarea
                id="ticket-description"
                placeholder="Include details that will help the support team"
                aria-invalid={Boolean(errors.description)}
                aria-describedby={errors.description ? "ticket-description-error" : undefined}
                {...register("description")}
              />
              {errors.description?.message ? (
                <p id="ticket-description-error" role="alert" className="text-sm text-destructive">
                  {errors.description.message}
                </p>
              ) : null}
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="ticket-category">Category</Label>
                <Select
                  id="ticket-category"
                  defaultValue=""
                  aria-invalid={Boolean(errors.category_id)}
                  aria-describedby={errors.category_id ? "ticket-category-error" : undefined}
                  {...register("category_id")}
                >
                  <option value="" disabled>
                    Choose a category
                  </option>
                  {categoriesQuery.data.data.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </Select>
                {errors.category_id?.message ? (
                  <p id="ticket-category-error" role="alert" className="text-sm text-destructive">
                    {errors.category_id.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="ticket-priority">Priority</Label>
                <Select id="ticket-priority" {...register("priority")}>
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </Select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={isSubmitting || mutation.isPending}>
                {isSubmitting || mutation.isPending ? "Creating" : "Create ticket"}
              </Button>
              <Button asChild variant="ghost">
                <Link to="/customer/tickets">Cancel</Link>
              </Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}
