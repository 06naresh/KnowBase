import { useMutation, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { ErrorState } from "@/components/feedback/error-state";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { invalidateNotificationQueries } from "@/features/notifications/query-keys";
import { getApiErrorMessage } from "@/services/api-client";

import { ticketsApi } from "./api";
import {
  publicReplySchema,
  type PublicReplyFormValues,
} from "./schemas";

export function PublicReplyEditor({ ticketId }: { ticketId: string }) {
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
      setNotice("Your reply was sent.");
      await queryClient.invalidateQueries({ queryKey: ["customer", "ticket", ticketId] });
      await queryClient.invalidateQueries({ queryKey: ["customer", "tickets"] });
      await invalidateNotificationQueries(queryClient);
    },
  });

  const onSubmit = async (values: PublicReplyFormValues) => {
    setNotice("");
    try {
      await mutation.mutateAsync(values.message);
    } catch (error) {
      setError("root", {
        message: getApiErrorMessage(error, "Your reply could not be sent."),
      });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <h2 className="text-xl font-semibold tracking-tight">Add a reply</h2>
      {errors.root?.message ? (
        <ErrorState message={errors.root.message} />
      ) : null}
      {mutation.isError && !errors.root ? (
        <ErrorState message="Your reply could not be sent." />
      ) : null}
      <div className="space-y-2">
        <Label htmlFor="public-reply">Your message</Label>
        <Textarea
          id="public-reply"
          placeholder="Type your reply to the support team"
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? "public-reply-error" : undefined}
          {...register("message")}
        />
        {errors.message?.message ? (
          <p id="public-reply-error" role="alert" className="text-sm text-destructive">
            {errors.message.message}
          </p>
        ) : null}
      </div>
      <Button type="submit" disabled={isSubmitting || mutation.isPending}>
        {isSubmitting || mutation.isPending ? "Sending" : "Send reply"}
      </Button>
      {notice ? (
        <p role="status" className="text-sm text-primary">
          {notice}
        </p>
      ) : null}
    </form>
  );
}
