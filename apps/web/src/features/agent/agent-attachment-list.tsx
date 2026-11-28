import { useState } from "react";
import { Download, Eye } from "lucide-react";

import { ErrorState } from "@/components/feedback/error-state";
import { Button } from "@/components/ui/button";
import { attachmentsApi } from "@/features/attachments/api";
import { formatBytes, formatDate } from "@/lib/format";
import { getApiErrorMessage } from "@/services/api-client";
import type { AttachmentData } from "@/types/api";

export function AgentAttachmentList({
  ticketId,
  attachments,
}: {
  ticketId: string;
  attachments: AttachmentData[];
}) {
  const [error, setError] = useState("");

  const openAttachment = async (attachment: AttachmentData, view: boolean) => {
    setError("");
    try {
      const blob = await attachmentsApi.download(ticketId, attachment.id);
      if (typeof URL.createObjectURL !== "function") {
        setError("File viewing is not supported in this browser.");
        return;
      }
      const url = URL.createObjectURL(blob);
      if (view) {
        const opened = window.open(url, "_blank", "noopener");
        if (!opened) {
          setError("Allow pop-ups to view this attachment.");
        }
        window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
      } else {
        const link = document.createElement("a");
        link.href = url;
        link.download = attachment.original_filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
      }
    } catch (downloadError) {
      setError(
        getApiErrorMessage(downloadError, "The attachment could not be opened."),
      );
    }
  };

  if (attachments.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="agent-attachments-heading" className="space-y-3">
      <h2 id="agent-attachments-heading" className="text-xl font-semibold tracking-tight">
        Attachments
      </h2>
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
                size="sm"
                variant="outline"
                onClick={() => void openAttachment(attachment, true)}
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
                View
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => void openAttachment(attachment, false)}
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Download
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
