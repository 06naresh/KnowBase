import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";

import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { invalidateNotificationQueries } from "@/features/notifications/query-keys";
import { ticketsApi } from "@/features/tickets/api";
import { formatDate } from "@/lib/format";
import { getApiErrorMessage } from "@/services/api-client";
import type { TicketAssignmentSummary } from "@/types/api";

import {
  assignmentSchema,
  type AssignmentFormValues,
} from "./schemas";

interface AssignmentControlsProps {
  ticketId: string;
  actorId: string;
  actorName: string;
  currentAssignment?: TicketAssignmentSummary | null;
}

export function AssignmentControls({
  ticketId,
  actorId,
  actorName,
  currentAssignment,
}: AssignmentControlsProps) {
  const queryClient = useQueryClient();
  const [error, setError] = useState("");
  const [pendingAssignment, setPendingAssignment] =
    useState<AssignmentFormValues | null>(null);
  const [confirmingUnassign, setConfirmingUnassign] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<AssignmentFormValues>({
    resolver: zodResolver(assignmentSchema),
    defaultValues: {
      assigned_to: currentAssignment?.assigned_to ?? actorId,
      assignment_note: "",
    },
  });

  const assignmentsQuery = useQuery({
    queryKey: ["agent", "assignments", ticketId],
    queryFn: () => ticketsApi.listAssignments(ticketId),
  });

  const candidates = useMemo(() => {
    const options = new Map<string, string>();
    options.set(actorId, actorName);
    for (const assignment of assignmentsQuery.data?.data ?? []) {
      if (assignment.assigned_to && assignment.assigned_to_name) {
        options.set(assignment.assigned_to, assignment.assigned_to_name);
      }
    }
    return Array.from(options, ([id, name]) => ({ id, name }));
  }, [actorId, actorName, assignmentsQuery.data]);

  const invalidateTicket = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["agent", "ticket", ticketId] }),
      queryClient.invalidateQueries({ queryKey: ["agent", "assignments", ticketId] }),
      queryClient.invalidateQueries({ queryKey: ["agent", "tickets"] }),
      queryClient.invalidateQueries({ queryKey: ["agent", "dashboard"] }),
      invalidateNotificationQueries(queryClient),
    ]);
  };

  const assignMutation = useMutation({
    mutationFn: (input: AssignmentFormValues) =>
      ticketsApi.assignTicket(ticketId, input),
    onSuccess: invalidateTicket,
  });

  const acceptMutation = useMutation({
    mutationFn: () => ticketsApi.acceptTicket(ticketId),
    onSuccess: invalidateTicket,
  });

  const unassignMutation = useMutation({
    mutationFn: () => ticketsApi.unassignTicket(ticketId),
    onSuccess: invalidateTicket,
  });

  const runAssignment = async (input: AssignmentFormValues) => {
    setError("");
    setPendingAssignment(null);
    try {
      await assignMutation.mutateAsync({
        assigned_to: input.assigned_to,
        assignment_note: input.assignment_note?.trim() || undefined,
      });
    } catch (assignmentError) {
      setError(getApiErrorMessage(assignmentError, "Assignment could not be updated."));
    }
  };

  const onSubmit = (values: AssignmentFormValues) => {
    if (
      currentAssignment?.assigned_to &&
      currentAssignment.assigned_to !== values.assigned_to
    ) {
      setPendingAssignment(values);
      return;
    }
    void runAssignment(values);
  };

  const handleAccept = async () => {
    setError("");
    try {
      await acceptMutation.mutateAsync();
    } catch (acceptError) {
      setError(getApiErrorMessage(acceptError, "The ticket could not be accepted."));
    }
  };

  const handleUnassign = async () => {
    setError("");
    try {
      await unassignMutation.mutateAsync();
      setConfirmingUnassign(false);
    } catch (unassignError) {
      setError(getApiErrorMessage(unassignError, "The ticket could not be unassigned."));
    }
  };

  const selectedAssignee = watch("assigned_to");

  return (
    <Card className="space-y-5 p-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Assignment</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Accept unassigned tickets or manage the current assignee.
        </p>
      </div>

      <p className="rounded-md bg-secondary px-4 py-3 text-sm">
        Current assignee:{" "}
        <strong>
          {currentAssignment?.assigned_to_name ?? "Unassigned"}
        </strong>
        {currentAssignment ? (
          <span className="text-muted-foreground">
            {" "}
            · assigned {formatDate(currentAssignment.assigned_at)}
          </span>
        ) : null}
      </p>

      {error ? <ErrorState message={error} /> : null}

      {!currentAssignment ? (
        <Button
          type="button"
          disabled={acceptMutation.isPending}
          onClick={() => void handleAccept()}
        >
          {acceptMutation.isPending ? "Accepting" : "Accept ticket"}
        </Button>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
        <div className="space-y-2">
          <Label htmlFor="agent-assignee">Assign to</Label>
          <Select
            id="agent-assignee"
            aria-invalid={Boolean(errors.assigned_to)}
            {...register("assigned_to")}
          >
            {candidates.map((candidate) => (
              <option key={candidate.id} value={candidate.id}>
                {candidate.name}
              </option>
            ))}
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
        <Button type="submit" variant="outline" disabled={isSubmitting || assignMutation.isPending}>
          {isSubmitting || assignMutation.isPending ? "Assigning" : "Assign ticket"}
        </Button>
      </form>

      {pendingAssignment ? (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 p-4">
          <p className="text-sm font-medium">
            Reassign this ticket away from {currentAssignment?.assigned_to_name}?
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            You may lose access to this ticket after reassignment.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              className="border-destructive text-destructive hover:bg-destructive/10"
              disabled={assignMutation.isPending}
              onClick={() => void runAssignment(pendingAssignment)}
            >
              Confirm reassignment
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setPendingAssignment(null)}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : null}

      {currentAssignment ? (
        <div className="border-t border-border pt-4">
          {!confirmingUnassign ? (
            <Button
              type="button"
              variant="ghost"
              onClick={() => setConfirmingUnassign(true)}
            >
              Unassign ticket
            </Button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm">Remove the current assignee?</span>
              <Button
                type="button"
                variant="outline"
                disabled={unassignMutation.isPending}
                onClick={() => void handleUnassign()}
              >
                Confirm unassign
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setConfirmingUnassign(false)}
              >
                Cancel
              </Button>
            </div>
          )}
        </div>
      ) : null}

      <div className="border-t border-border pt-4">
        <h3 className="text-sm font-semibold">Assignment history</h3>
        {assignmentsQuery.isPending ? (
          <LoadingState label="Loading assignment history" />
        ) : assignmentsQuery.isError ? (
          <ErrorState
            message="Assignment history could not be loaded."
            onRetry={() => void assignmentsQuery.refetch()}
          />
        ) : (assignmentsQuery.data?.data.length ?? 0) === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            No assignment history yet.
          </p>
        ) : (
          <ol className="mt-3 space-y-2">
            {assignmentsQuery.data?.data.map((assignment) => (
              <li key={assignment.id} className="text-sm">
                <span className="font-medium">
                  {assignment.assigned_to_name ?? "Unassigned"}
                </span>
                <span className="text-muted-foreground">
                  {" "}
                  · {formatDate(assignment.assigned_at)}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>

      <p className="sr-only">Selected assignee: {selectedAssignee}</p>
    </Card>
  );
}
