import { useMutation, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { ErrorState } from "@/components/feedback/error-state";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getApiErrorMessage } from "@/services/api-client";
import { invalidateNotificationQueries } from "@/features/notifications/query-keys";
import { ticketsApi } from "@/features/tickets/api";
import {
  publicReplySchema,
  type PublicReplyFormValues,
} from "@/features/tickets/schemas";

export function AgentPublicReplyEditor({ ticketId }: { ticketId: string }) {
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState("");
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PublicReplyFormValues>({
    resolver: zodResolver(publicReplySchema),
    defaultValues: { message: "" },
  });

  const mutation = useMutation({
    mutationFn: (message: string) => ticketsApi.addMessage(ticketId, message),
    onSuccess: async () => {
      reset();
      setNotice("Your public reply was sent.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["agent", "ticket", ticketId] }),
        queryClient.invalidateQueries({ queryKey: ["agent", "tickets"] }),
        queryClient.invalidateQueries({ queryKey: ["agent", "dashboard"] }),
        invalidateNotificationQueries(queryClient),
      ]);
    },
  });

  const onSubmit = async (values: PublicReplyFormValues) => {
    setNotice("");
    try {
      await mutation.mutateAsync(values.message);
    } catch (error) {
      setError("root", {
        message: getApiErrorMessage(error, "Your public reply could not be sent."),
      });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Public reply</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Visible to the customer in the ticket conversation.
        </p>
      </div>
      {errors.root?.message ? <ErrorState message={errors.root.message} /> : null}
      <div className="space-y-2">
        <Label htmlFor="agent-public-reply">Your public reply</Label>
        <Textarea
          id="agent-public-reply"
          placeholder="Write a response for the customer"
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? "agent-public-reply-error" : undefined}
          {...register("message")}
        />
        {errors.message?.message ? (
          <p
            id="agent-public-reply-error"
            role="alert"
            className="text-sm text-destructive"
          >
            {errors.message.message}
          </p>
        ) : null}
      </div>
      <Button type="submit" disabled={isSubmitting || mutation.isPending}>
        {isSubmitting || mutation.isPending ? "Sending" : "Send public reply"}
      </Button>
      {notice ? (
        <p role="status" className="text-sm text-primary">
          {notice}
        </p>
      ) : null}
    </form>
  );
}
