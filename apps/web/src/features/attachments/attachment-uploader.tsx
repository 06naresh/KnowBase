import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type ChangeEvent } from "react";

import { ErrorState } from "@/components/feedback/error-state";
import { Label } from "@/components/ui/label";
import { getApiErrorMessage } from "@/services/api-client";

import { attachmentsApi } from "./api";

const MAX_FILE_SIZE = 2 * 1024 * 1024;
const MAX_FILES = 3;
const ALLOWED_EXTENSIONS = ["pdf", "png", "jpg", "jpeg"];
const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/jpg",
  "",
]);

interface AttachmentUploaderProps {
  ticketId: string;
  currentCount: number;
  onUploaded?: () => void;
}

function validateFiles(files: File[], remainingSlots: number): string | null {
  if (files.length > remainingSlots) {
    return `You can attach up to ${MAX_FILES} files per ticket.`;
  }

  for (const file of files) {
    const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      return "Only PDF, PNG, JPG, and JPEG files are allowed.";
    }
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return "That file type is not supported.";
    }
    if (file.size === 0) {
      return "Empty files cannot be attached.";
    }
    if (file.size > MAX_FILE_SIZE) {
      return "Each file must be 2 MB or smaller.";
    }
  }

  return null;
}

export function AttachmentUploader({
  ticketId,
  currentCount,
  onUploaded,
}: AttachmentUploaderProps) {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [uploading, setUploading] = useState(false);

  const handleFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    setError("");
    setNotice("");
    if (files.length === 0) {
      return;
    }

    const validationError = validateFiles(files, MAX_FILES - currentCount);
    if (validationError) {
      setError(validationError);
      return;
    }

    setUploading(true);
    try {
      for (const file of files) {
        await attachmentsApi.upload(ticketId, file);
      }
      await queryClient.invalidateQueries({
        queryKey: ["customer", "ticket", ticketId],
      });
      onUploaded?.();
      setNotice(files.length === 1 ? "File uploaded." : "Files uploaded.");
    } catch (uploadError) {
      setError(getApiErrorMessage(uploadError, "The file could not be uploaded."));
    } finally {
      setUploading(false);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  };

  const remaining = Math.max(0, MAX_FILES - currentCount);

  return (
    <section aria-labelledby="attachment-uploader-heading" className="space-y-3">
      <h2 id="attachment-uploader-heading" className="text-lg font-semibold">
        Attachments
      </h2>
      {error ? <ErrorState message={error} /> : null}
      {remaining === 0 ? (
        <p className="text-sm text-muted-foreground">
          This ticket already has the maximum of {MAX_FILES} attachments.
        </p>
      ) : (
        <div className="space-y-2">
          <Label htmlFor="attachment-file">Add files</Label>
          <input
            ref={inputRef}
            id="attachment-file"
            type="file"
            multiple
            accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
            onChange={(event) => void handleFiles(event)}
            className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-md file:border-0 file:bg-secondary file:px-3 file:py-2 file:text-sm file:font-medium file:text-secondary-foreground hover:file:bg-secondary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <p className="text-xs text-muted-foreground">
            PDF, PNG, JPG, or JPEG up to 2 MB each. Maximum {MAX_FILES} files.
          </p>
          {uploading ? (
            <p role="status" className="text-sm text-muted-foreground">
              Uploading files…
            </p>
          ) : null}
        </div>
      )}
      {notice ? (
        <p role="status" className="text-sm text-primary">
          {notice}
        </p>
      ) : null}
    </section>
  );
}
