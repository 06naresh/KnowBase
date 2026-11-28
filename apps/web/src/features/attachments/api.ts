import { apiClient } from "@/services/api-client";
import type {
  AttachmentDeleteResponse,
  AttachmentListResponse,
  AttachmentResponse,
} from "@/types/api";

export const attachmentsApi = {
  list(ticketId: string): Promise<AttachmentListResponse> {
    return apiClient.request<AttachmentListResponse>(
      `/tickets/${ticketId}/attachments`,
      {},
      { authenticated: true },
    );
  },

  upload(ticketId: string, file: File): Promise<AttachmentResponse> {
    const body = new FormData();
    body.append("file", file);
    return apiClient.request<AttachmentResponse>(
      `/tickets/${ticketId}/attachments`,
      { method: "POST", body },
      { authenticated: true },
    );
  },

  download(ticketId: string, attachmentId: string): Promise<Blob> {
    return apiClient.request<Blob>(
      `/tickets/${ticketId}/attachments/${attachmentId}/download`,
      {},
      { authenticated: true, responseType: "blob" },
    );
  },

  remove(
    ticketId: string,
    attachmentId: string,
  ): Promise<AttachmentDeleteResponse> {
    return apiClient.request<AttachmentDeleteResponse>(
      `/tickets/${ticketId}/attachments/${attachmentId}`,
      { method: "DELETE" },
      { authenticated: true },
    );
  },
};
