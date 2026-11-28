import { apiClient } from "@/services/api-client";
import type {
  PublicMessageListResponse,
  PublicMessageResponse,
  TicketCategoryListResponse,
  TicketCreatedResponse,
  TicketDetailData,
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

  listCategories(): Promise<TicketCategoryListResponse> {
    return apiClient.request<TicketCategoryListResponse>("/categories", {}, {
      authenticated: true,
    });
  },
};

export type { TicketDetailData };
