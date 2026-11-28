import { useMutation, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ErrorState } from "@/components/feedback/error-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  allowedNextStatuses,
  humanizeTicketValue,
  ticketPriorities,
} from "@/features/agent/lifecycle";
import { invalidateNotificationQueries } from "@/features/notifications/query-keys";
import { ticketsApi } from "@/features/tickets/api";
import { getApiErrorMessage } from "@/services/api-client";
import type { TicketDetailData, TicketPriority, TicketStatus } from "@/types/api";

const adminAssignmentSchema = z.object({
  assigned_to: z
    .string()
    .trim()
    .min(1, "Choose an assignee")
    .refine(
      (value) =>
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
          value,
        ),
      { message: "Choose a valid assignee" },
    ),
  assignment_note: z
    .string()
    .trim()
    .max(1000, "Assignment note must be at most 1,000 characters")
    .optional(),
});

type AdminAssignmentFormValues = z.infer<typeof adminAssignmentSchema>;

interface AssignableUser {
  id: string;
  name: string;
}

interface AdminTicketControlsProps {
  ticket: TicketDetailData;
  assignableUsers: AssignableUser[];
}

type PendingAction =
  | { kind: "assign"; values: AdminAssignmentFormValues }
  | { kind: "unassign" };

export function AdminTicketControls({
  ticket,
  assignableUsers,
}: AdminTicketControlsProps) {
  const queryClient = useQueryClient();
  const currentAssigneeId = ticket.current_assignment?.assigned_to ?? "";
  const currentAssigneeName =
    ticket.current_assignment?.assigned_to_name ?? "Unassigned";

  const [nextStatus, setNextStatus] = useState<TicketStatus>(ticket.status);
  const [nextPriority, setNextPriority] = useState<TicketPriority>(ticket.priority);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AdminAssignmentFormValues>({
    resolver: zodResolver(adminAssignmentSchema),
    defaultValues: {
      assigned_to: currentAssigneeId,
      assignment_note: "",
    },
  });

  useEffect(() => {
    setNextStatus(ticket.status);
    setNextPriority(ticket.priority);
    setReason("");
    reset({ assigned_to: currentAssigneeId, assignment_note: "" });
  }, [currentAssigneeId, reset, ticket.id, ticket.priority, ticket.status]);

  const invalidateTicketViews = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin", "tickets"] }),
      queryClient.invalidateQueries({ queryKey: ["admin", "ticket", ticket.id] }),
      queryClient.invalidateQueries({
        queryKey: ["admin", "ticket-history", ticket.id],
      }),
      queryClient.invalidateQueries({
        queryKey: ["admin", "internal-notes", ticket.id],
      }),
      invalidateNotificationQueries(queryClient),
    ]);
  };

  const assignMutation = useMutation({
    mutationFn: (values: AdminAssignmentFormValues) =>
      ticketsApi.assignTicket(ticket.id, {
        assigned_to: values.assigned_to,
        assignment_note: values.assignment_note || undefined,
      }),
    onSuccess: invalidateTicketViews,
  });

  const unassignMutation = useMutation({
    mutationFn: () => ticketsApi.unassignTicket(ticket.id),
    onSuccess: invalidateTicketViews,
  });

  const statusMutation = useMutation({
    mutationFn: () =>
      ticketsApi.changeStatus(ticket.id, {
        status: nextStatus,
        reason: reason.trim() || undefined,
      }),
    onSuccess: invalidateTicketViews,
  });

  const priorityMutation = useMutation({
    mutationFn: () => ticketsApi.changePriority(ticket.id, nextPriority),
    onSuccess: invalidateTicketViews,
  });

  const assigneeOptions = useMemo(() => {
    const options = new Map(assignableUsers.map((user) => [user.id, user.name]));
    if (currentAssigneeId) {
      options.set(currentAssigneeId, currentAssigneeName);
    }
    return Array.from(options, ([id, name]) => ({ id, name }));
  }, [assignableUsers, currentAssigneeId, currentAssigneeName]);

  const runAssign = async (values: AdminAssignmentFormValues) => {
    setPendingAction(null);
    setError("");
    try {
      await assignMutation.mutateAsync({
        assigned_to: values.assigned_to,
        assignment_note: values.assignment_note || undefined,
      });
      reset({ assigned_to: values.assigned_to, assignment_note: "" });
    } catch (mutationError) {
      setError(getApiErrorMessage(mutationError, "Assignment could not be updated."));
    }
  };

  const runUnassign = async () => {
    setPendingAction(null);
    setError("");
    try {
      await unassignMutation.mutateAsync();
    } catch (mutationError) {
      setError(getApiErrorMessage(mutationError, "The ticket could not be unassigned."));
    }
  };

  const handleStatusChange = async () => {
    setError("");
    try {
      await statusMutation.mutateAsync();
      setReason("");
    } catch (mutationError) {
      setError(getApiErrorMessage(mutationError, "Status could not be updated."));
    }
  };

  const handlePriorityChange = async () => {
    setError("");
    try {
      await priorityMutation.mutateAsync();
    } catch (mutationError) {
      setError(getApiErrorMessage(mutationError, "Priority could not be updated."));
    }
  };

  const onAssignSubmit = (values: AdminAssignmentFormValues) => {
    if (currentAssigneeId && currentAssigneeId !== values.assigned_to) {
      setPendingAction({ kind: "assign", values });
      return;
    }
    void runAssign(values);
  };

  const validNextStatuses = allowedNextStatuses[ticket.status] ?? [];
  const pendingAssigneeName =
    pendingAction?.kind === "assign"
      ? assigneeOptions.find(
          (option) => option.id === pendingAction.values.assigned_to,
        )?.name ?? "the selected user"
      : "";

  return (
    <Card className="space-y-6 p-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">
          Administrative controls
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Assignment, status, and priority changes are authorized by the backend.
        </p>
      </div>

      {error ? <ErrorState message={error} /> : null}

      <div className="space-y-3">
        <p className="rounded-md bg-secondary px-4 py-3 text-sm">
          Current assignee: <strong>{currentAssigneeName}</strong>
        </p>

        <form onSubmit={handleSubmit(onAssignSubmit)} className="space-y-3" noValidate>
          <div className="space-y-2">
            <Label htmlFor="admin-assignee">Assign to</Label>
            <Select
              id="admin-assignee"
              aria-invalid={Boolean(errors.assigned_to)}
              {...register("assigned_to")}
            >
              {assigneeOptions.length === 0 ? (
                <option value="">No active agents or administrators</option>
              ) : (
                assigneeOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))
              )}
            </Select>
            {errors.assigned_to?.message ? (
              <p role="alert" className="text-sm text-destructive">
                {errors.assigned_to.message}
              </p>
            ) : null}
          </div>

          <Input
            aria-label="Assignment note"
            placeholder="Optional assignment note"
            maxLength={1000}
            {...register("assignment_note")}
          />
          {errors.assignment_note?.message ? (
            <p role="alert" className="text-sm text-destructive">
              {errors.assignment_note.message}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={isSubmitting || assignMutation.isPending}>
              {assignMutation.isPending ? "Assigning" : "Assign ticket"}
            </Button>
            {currentAssigneeId ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => setPendingAction({ kind: "unassign" })}
              >
                Unassign ticket
              </Button>
            ) : null}
          </div>
        </form>
      </div>

      <div className="space-y-3 border-t border-border pt-5">
        <Label htmlFor="admin-ticket-status">Status</Label>
        <p className="text-sm text-muted-foreground">
          Current status: {humanizeTicketValue(ticket.status)}
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Select
            id="admin-ticket-status"
            value={nextStatus}
            onChange={(event) => setNextStatus(event.target.value as TicketStatus)}
            disabled={validNextStatuses.length === 0}
          >
            {validNextStatuses.map((option) => (
              <option key={option} value={option}>
                {humanizeTicketValue(option)}
              </option>
            ))}
          </Select>
          <Button
            type="button"
            disabled={
              statusMutation.isPending ||
              nextStatus === ticket.status ||
              validNextStatuses.length === 0
            }
            onClick={() => void handleStatusChange()}
          >
            {statusMutation.isPending ? "Updating" : "Update status"}
          </Button>
        </div>
        <Input
          aria-label="Status change reason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Optional reason for this status change"
          maxLength={500}
        />
      </div>

      <div className="space-y-3 border-t border-border pt-5">
        <Label htmlFor="admin-ticket-priority">Priority</Label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Select
            id="admin-ticket-priority"
            value={nextPriority}
            onChange={(event) => setNextPriority(event.target.value as TicketPriority)}
          >
            {ticketPriorities.map((option) => (
              <option key={option} value={option}>
                {humanizeTicketValue(option)}
              </option>
            ))}
          </Select>
          <Button
            type="button"
            variant="outline"
            disabled={priorityMutation.isPending || nextPriority === ticket.priority}
            onClick={() => void handlePriorityChange()}
          >
            {priorityMutation.isPending ? "Updating" : "Update priority"}
          </Button>
        </div>
      </div>

      {pendingAction ? (
        <ConfirmDialog
          title={pendingAction.kind === "assign" ? "Reassign this ticket?" : "Remove the assignee?"}
          description={
            pendingAction.kind === "assign"
              ? `Reassign from ${currentAssigneeName} to ${pendingAssigneeName}?`
              : `${currentAssigneeName} will no longer be assigned to this ticket.`
          }
          confirmLabel={pendingAction.kind === "assign" ? "Confirm reassignment" : "Confirm unassign"}
          destructive
          onCancel={() => setPendingAction(null)}
          onConfirm={() => {
            if (pendingAction.kind === "assign") {
              void runAssign(pendingAction.values);
            } else {
              void runUnassign();
            }
          }}
        />
      ) : null}
    </Card>
  );
}
