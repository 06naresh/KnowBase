import { Badge } from "@/components/ui/badge";
import type { TicketPriority, TicketStatus } from "@/types/api";

const statusLabels: Record<TicketStatus, string> = {
  OPEN: "Open",
  IN_PROGRESS: "In progress",
  WAITING_FOR_CUSTOMER: "Waiting for you",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
};

const priorityLabels: Record<TicketPriority, string> = {
  LOW: "Low priority",
  MEDIUM: "Medium priority",
  HIGH: "High priority",
  URGENT: "Urgent priority",
};

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  return <Badge variant="secondary">{statusLabels[status] ?? status}</Badge>;
}

export function TicketPriorityBadge({ priority }: { priority: TicketPriority }) {
  return <Badge variant="outline">{priorityLabels[priority] ?? priority}</Badge>;
}
