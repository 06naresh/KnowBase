import { apiClient } from "@/services/api-client";
import type {
  AssignmentListResponse,
  AssignmentResponse,
  InternalNoteListResponse,
  InternalNoteResponse,
  PublicMessageListResponse,
  PublicMessageResponse,
  TicketCategoryListResponse,
  TicketCreatedResponse,
  TicketDetailData,
  TicketHistoryResponse,
  TicketListResponse,
  TicketPriority,
  TicketResponse,
  TicketStatus,
} from "@/types/api";

export interface TicketQuery {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: TicketStatus | "";
  priority?: TicketPriority | "";
  categoryId?: string;
  assignedTo?: string;
  sortBy?: "created_at" | "updated_at" | "ticket_number" | "status" | "priority";
  sortOrder?: "asc" | "desc";
}

export interface CreateTicketInput {
  subject: string;
  description: string;
  category_id: string;
  priority: TicketPriority;
}

export interface ReopenTicketInput {
  reason?: string;
}

export interface ChangeTicketStatusInput {
  status: TicketStatus;
  reason?: string;
}

export interface AssignTicketInput {
  assigned_to: string;
  assignment_note?: string;
}

function buildTicketQuery(query: TicketQuery): string {
  const params = new URLSearchParams();
  params.set("page", String(query.page ?? 1));
  params.set("page_size", String(query.pageSize ?? 10));

  if (query.search) {
    params.set("search", query.search);
  }
  if (query.status) {
    params.set("status", query.status);
  }
  if (query.priority) {
    params.set("priority", query.priority);
  }
  if (query.categoryId) {
    params.set("category_id", query.categoryId);
  }
  if (query.assignedTo) {
    params.set("assigned_to", query.assignedTo);
  }
  if (query.sortBy) {
    params.set("sort_by", query.sortBy);
  }
  if (query.sortOrder) {
    params.set("sort_order", query.sortOrder);
  }

  return `?${params.toString()}`;
}

export const ticketsApi = {
  list(query: TicketQuery = {}): Promise<TicketListResponse> {
    return apiClient.request<TicketListResponse>(
      `/tickets${buildTicketQuery(query)}`,
      {},
      { authenticated: true },
    );
  },

  get(ticketId: string): Promise<TicketResponse> {
    return apiClient.request<TicketResponse>(`/tickets/${ticketId}`, {}, {
      authenticated: true,
    });
  },

  create(input: CreateTicketInput): Promise<TicketCreatedResponse> {
    return apiClient.request<TicketCreatedResponse>(
      "/tickets",
      { method: "POST", body: JSON.stringify(input) },
      { authenticated: true },
    );
  },

  reopen(
    ticketId: string,
    input: ReopenTicketInput = {},
  ): Promise<TicketResponse> {
    return apiClient.request<TicketResponse>(
      `/tickets/${ticketId}/reopen`,
      { method: "POST", body: JSON.stringify(input) },
      { authenticated: true },
    );
  },

  changeStatus(
    ticketId: string,
    input: ChangeTicketStatusInput,
  ): Promise<TicketResponse> {
    return apiClient.request<TicketResponse>(
      `/tickets/${ticketId}/status`,
      { method: "PATCH", body: JSON.stringify(input) },
      { authenticated: true },
    );
  },

  changePriority(
    ticketId: string,
    priority: TicketPriority,
  ): Promise<TicketResponse> {
    return apiClient.request<TicketResponse>(
      `/tickets/${ticketId}/priority`,
      { method: "PATCH", body: JSON.stringify({ priority }) },
      { authenticated: true },
    );
  },

  listMessages(ticketId: string): Promise<PublicMessageListResponse> {
    return apiClient.request<PublicMessageListResponse>(
      `/tickets/${ticketId}/messages`,
      {},
      { authenticated: true },
    );
  },

  addMessage(ticketId: string, message: string): Promise<PublicMessageResponse> {
    return apiClient.request<PublicMessageResponse>(
      `/tickets/${ticketId}/messages`,
      { method: "POST", body: JSON.stringify({ message }) },
      { authenticated: true },
    );
  },

  listInternalNotes(ticketId: string): Promise<InternalNoteListResponse> {
    return apiClient.request<InternalNoteListResponse>(
      `/tickets/${ticketId}/internal-notes`,
      {},
      { authenticated: true },
    );
  },

  addInternalNote(
    ticketId: string,
    note: string,
  ): Promise<InternalNoteResponse> {
    return apiClient.request<InternalNoteResponse>(
      `/tickets/${ticketId}/internal-notes`,
      { method: "POST", body: JSON.stringify({ note }) },
      { authenticated: true },
    );
  },

  listAssignments(ticketId: string): Promise<AssignmentListResponse> {
    return apiClient.request<AssignmentListResponse>(
      `/tickets/${ticketId}/assignments`,
      {},
      { authenticated: true },
    );
  },

  assignTicket(
    ticketId: string,
    input: AssignTicketInput,
  ): Promise<AssignmentResponse> {
    return apiClient.request<AssignmentResponse>(
      `/tickets/${ticketId}/assignments`,
      { method: "POST", body: JSON.stringify(input) },
      { authenticated: true },
    );
  },

  unassignTicket(ticketId: string): Promise<AssignmentResponse> {
    return apiClient.request<AssignmentResponse>(
      `/tickets/${ticketId}/assignments/current`,
      { method: "DELETE" },
      { authenticated: true },
    );
  },

  acceptTicket(ticketId: string): Promise<AssignmentResponse> {
    return apiClient.request<AssignmentResponse>(
      `/tickets/${ticketId}/assignments/accept`,
      { method: "POST", body: JSON.stringify({}) },
      { authenticated: true },
    );
  },

  getHistory(ticketId: string): Promise<TicketHistoryResponse> {
    return apiClient.request<TicketHistoryResponse>(
      `/tickets/${ticketId}/history`,
      {},
      { authenticated: true },
    );
  },

  listCategories(): Promise<TicketCategoryListResponse> {
    return apiClient.request<TicketCategoryListResponse>("/categories", {}, {
      authenticated: true,
    });
  },
};

export type { TicketDetailData };
