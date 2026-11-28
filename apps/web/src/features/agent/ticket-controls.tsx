import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { ErrorState } from "@/components/feedback/error-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { invalidateNotificationQueries } from "@/features/notifications/query-keys";
import { ticketsApi } from "@/features/tickets/api";
import { getApiErrorMessage } from "@/services/api-client";
import type { TicketPriority, TicketStatus } from "@/types/api";

import {
  allowedNextStatuses,
  humanizeTicketValue,
  ticketPriorities,
} from "./lifecycle";

interface TicketControlsProps {
  ticketId: string;
  status: TicketStatus;
  priority: TicketPriority;
}

export function TicketControls({
  ticketId,
  status,
  priority,
}: TicketControlsProps) {
  const queryClient = useQueryClient();
  const [nextStatus, setNextStatus] = useState<TicketStatus>(
    allowedNextStatuses[status][0] ?? status,
  );
  const [nextPriority, setNextPriority] = useState<TicketPriority>(priority);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setNextStatus(allowedNextStatuses[status][0] ?? status);
  }, [status]);

  useEffect(() => {
    setNextPriority(priority);
  }, [priority]);

  const invalidateTicket = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["agent", "ticket", ticketId] }),
      queryClient.invalidateQueries({ queryKey: ["agent", "tickets"] }),
      queryClient.invalidateQueries({ queryKey: ["agent", "dashboard"] }),
      invalidateNotificationQueries(queryClient),
    ]);
  };

  const statusMutation = useMutation({
    mutationFn: () =>
      ticketsApi.changeStatus(ticketId, {
        status: nextStatus,
        reason: reason.trim() || undefined,
      }),
    onSuccess: invalidateTicket,
  });

  const priorityMutation = useMutation({
    mutationFn: () => ticketsApi.changePriority(ticketId, nextPriority),
    onSuccess: invalidateTicket,
  });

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

  const validNextStatuses = allowedNextStatuses[status] ?? [];

  return (
    <Card className="space-y-5 p-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Ticket controls</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Changes follow the approved ticket lifecycle.
        </p>
      </div>

      {error ? <ErrorState message={error} /> : null}

      <div className="space-y-3">
        <Label htmlFor="agent-status">Status</Label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Select
            id="agent-status"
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
            disabled={statusMutation.isPending || nextStatus === status}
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
        <Label htmlFor="agent-priority">Priority</Label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Select
            id="agent-priority"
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
            disabled={priorityMutation.isPending || nextPriority === priority}
            onClick={() => void handlePriorityChange()}
          >
            {priorityMutation.isPending ? "Updating" : "Update priority"}
          </Button>
        </div>
      </div>
    </Card>
  );
}
