import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ticketsApi } from "@/features/tickets/api";
import { formatDate } from "@/lib/format";
import { getApiErrorMessage } from "@/services/api-client";

const adminInternalNoteSchema = z.object({
  note: z
    .string()
    .trim()
    .min(1, "Enter an internal note")
    .max(10_000, "Note must be at most 10,000 characters"),
});

type AdminInternalNoteFormValues = z.infer<typeof adminInternalNoteSchema>;

export function AdminInternalNotesPanel({ ticketId }: { ticketId: string }) {
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AdminInternalNoteFormValues>({
    resolver: zodResolver(adminInternalNoteSchema),
    defaultValues: { note: "" },
  });

  const notesQuery = useQuery({
    queryKey: ["admin", "internal-notes", ticketId],
    queryFn: () => ticketsApi.listInternalNotes(ticketId),
  });

  const mutation = useMutation({
    mutationFn: (note: string) => ticketsApi.addInternalNote(ticketId, note),
    onSuccess: async () => {
      reset();
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["admin", "internal-notes", ticketId],
        }),
        queryClient.invalidateQueries({ queryKey: ["admin", "ticket", ticketId] }),
      ]);
    },
  });

  const onSubmit = async (values: AdminInternalNoteFormValues) => {
    try {
      await mutation.mutateAsync(values.note);
    } catch (mutationError) {
      setError("root", {
        message: getApiErrorMessage(mutationError, "The internal note could not be added."),
      });
    }
  };

  const notes = notesQuery.data?.data ?? [];

  return (
    <section
      aria-label="Internal notes — support team only"
      className="rounded-lg border border-amber-300 bg-amber-50/70 p-5 dark:border-amber-800 dark:bg-amber-950/20"
    >
      <h2 className="text-xl font-semibold tracking-tight">
        Internal notes
      </h2>
      <p className="mt-1 text-sm font-medium text-amber-900 dark:text-amber-300">
        Support-team only — customers cannot see these notes.
      </p>

      {errors.root?.message ? (
        <div className="mt-4">
          <ErrorState message={errors.root.message} />
        </div>
      ) : null}

      <div className="mt-5">
        {notesQuery.isPending ? (
          <LoadingState label="Loading internal notes" />
        ) : notesQuery.isError ? (
          <ErrorState
            message="Internal notes could not be loaded."
            onRetry={() => void notesQuery.refetch()}
          />
        ) : notes.length === 0 ? (
          <EmptyState
            title="No internal notes"
            description="Private support-team notes will appear here."
          />
        ) : (
          <ol className="space-y-3">
            {notes.map((note) => (
              <li
                key={note.id}
                className="rounded-md border border-amber-300/80 bg-card p-4"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm font-semibold">{note.author_name}</p>
                  <time
                    dateTime={note.created_at}
                    className="text-xs text-muted-foreground"
                  >
                    {formatDate(note.created_at)}
                  </time>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm text-foreground">
                  {note.note}
                </p>
              </li>
            ))}
          </ol>
        )}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-3" noValidate>
        <div className="space-y-2">
          <Label htmlFor="admin-internal-note">Add an internal note</Label>
          <Textarea
            id="admin-internal-note"
            placeholder="Private context for other support staff"
            aria-invalid={Boolean(errors.note)}
            {...register("note")}
          />
          {errors.note?.message ? (
            <p role="alert" className="text-sm text-destructive">
              {errors.note.message}
            </p>
          ) : null}
        </div>
        <Button type="submit" disabled={isSubmitting || mutation.isPending}>
          {isSubmitting || mutation.isPending ? "Adding note" : "Add internal note"}
        </Button>
      </form>
    </section>
  );
}
