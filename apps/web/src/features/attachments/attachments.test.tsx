import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@/services/api-client";
import { mockBinaryResponse, installFetchMock, mockFetchResponse } from "@/test/fetch";
import { renderWithRouter } from "@/test/render";

import { attachmentsApi } from "./api";
import { AttachmentUploader } from "./attachment-uploader";

const ticketId = "22222222-2222-4222-8222-222222222222";
const attachmentId = "77777777-7777-4777-8777-777777777777";

describe("customer attachments", () => {
  beforeEach(() => {
    apiClient.setAccessToken("test-access-token");
  });

  afterEach(() => {
    apiClient.setAccessToken(null);
    vi.unstubAllGlobals();
  });

  it("rejects unsupported files before calling the API", async () => {
    const fetchMock = installFetchMock(() => mockFetchResponse({ data: [] }));
    const file = new File(["not a pdf"], "notes.txt", { type: "text/plain" });

    renderWithRouter(
      <AttachmentUploader ticketId={ticketId} currentCount={0} />,
    );
    fireEvent.change(screen.getByLabelText("Add files"), {
      target: { files: [file] },
    });

    expect(
      await screen.findByText("Only PDF, PNG, JPG, and JPEG files are allowed."),
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects files over 2 MB before calling the API", async () => {
    const user = userEvent.setup();
    const fetchMock = installFetchMock(() => mockFetchResponse({ data: [] }));
    const file = new File([new Uint8Array(2 * 1024 * 1024 + 1)], "large.pdf", {
      type: "application/pdf",
    });

    renderWithRouter(
      <AttachmentUploader ticketId={ticketId} currentCount={0} />,
    );
    await user.upload(screen.getByLabelText("Add files"), file);

    expect(
      await screen.findByText("Each file must be 2 MB or smaller."),
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("uploads with FormData without a JSON content type", async () => {
    const user = userEvent.setup();
    const fetchMock = installFetchMock((url) => {
      if (url.includes(`/tickets/${ticketId}/attachments`)) {
        return mockFetchResponse(
          {
            data: {
              id: attachmentId,
              original_filename: "report.pdf",
              content_type: "application/pdf",
              file_size: 8,
              uploaded_by: "11111111-1111-4111-8111-111111111111",
              created_at: "2026-11-21T10:00:00Z",
            },
            message: "Attachment uploaded successfully",
          },
          201,
        );
      }
      return mockFetchResponse({ data: [] });
    });
    const file = new File(["%PDF-1.4"], "report.pdf", {
      type: "application/pdf",
    });

    renderWithRouter(
      <AttachmentUploader ticketId={ticketId} currentCount={1} />,
    );
    await user.upload(screen.getByLabelText("Add files"), file);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
    });
    const init = fetchMock.mock.calls[0][1] as RequestInit;
    const headers = new Headers(init.headers);
    expect(headers.get("Authorization")).toBe("Bearer test-access-token");
    expect(headers.has("Content-Type")).toBe(false);
    expect(init.body).toBeInstanceOf(FormData);
    expect(await screen.findByText("File uploaded.")).toBeInTheDocument();
  });

  it("downloads through an authorized binary response", async () => {
    const blob = new Blob(["%PDF-1.4"], { type: "application/pdf" });
    const fetchMock = installFetchMock((url) => {
      if (url.includes(`/attachments/${attachmentId}/download`)) {
        return mockBinaryResponse(blob);
      }
      return mockFetchResponse({ data: [] });
    });

    const result = await attachmentsApi.download(ticketId, attachmentId);

    expect(result).toBe(blob);
    const [url, rawInit] = fetchMock.mock.calls[0];
    const init = rawInit as RequestInit;
    expect(String(url)).toContain(`/attachments/${attachmentId}/download`);
    expect(new Headers(init.headers).get("Authorization")).toBe(
      "Bearer test-access-token",
    );
  });
});
