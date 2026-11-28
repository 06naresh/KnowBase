import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Download, Trash2 } from "lucide-react";
import { useState } from "react";

import { ErrorState } from "@/components/feedback/error-state";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/auth-provider";
import { formatBytes, formatDate } from "@/lib/format";
import { getApiErrorMessage } from "@/services/api-client";
import type { AttachmentData } from "@/types/api";

import { attachmentsApi } from "./api";

interface AttachmentListProps {
  ticketId: string;
  attachments: AttachmentData[];
}

export function AttachmentList({ ticketId, attachments }: AttachmentListProps) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [error, setError] = useState("");

  const deleteMutation = useMutation({
    mutationFn: (attachmentId: string) =>
      attachmentsApi.remove(ticketId, attachmentId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["customer", "ticket", ticketId],
      });
    },
  });

  const handleDownload = async (attachment: AttachmentData) => {
    setError("");
    try {
      const blob = await attachmentsApi.download(ticketId, attachment.id);
      if (typeof URL.createObjectURL !== "function") {
        setError("Downloads are not supported in this browser.");
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = attachment.original_filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (downloadError) {
      setError(getApiErrorMessage(downloadError, "The file could not be downloaded."));
    }
  };

  const handleDelete = async (attachmentId: string) => {
    setError("");
    try {
      await deleteMutation.mutateAsync(attachmentId);
    } catch (deleteError) {
      setError(getApiErrorMessage(deleteError, "The file could not be deleted."));
    }
  };

  if (attachments.length === 0) {
    return null;
  }

  return (
    <div className="space-y-3">
      {error ? <ErrorState message={error} /> : null}
      <ul className="divide-y divide-border rounded-lg border border-border bg-card">
        {attachments.map((attachment) => (
          <li
            key={attachment.id}
            className="flex flex-wrap items-center justify-between gap-3 p-4"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">
                {attachment.original_filename}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {formatBytes(attachment.file_size)} · {formatDate(attachment.created_at)}
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleDownload(attachment)}
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Download
              </Button>
              {user?.id === attachment.uploaded_by ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={deleteMutation.isPending}
                  onClick={() => void handleDelete(attachment.id)}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Delete
                </Button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
