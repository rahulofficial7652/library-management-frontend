"use client";

import React, { useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileUp,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { validatePdfFile } from "@/lib/validators";
import { booksService } from "@/services/books.service";
import { ApiClientError } from "@/types/api";
import type { BookResponseDTO } from "@/types/book";

interface UploadEbookDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  book: BookResponseDTO | null;
  onUploaded: (updatedBook: BookResponseDTO) => void;
}

type UploadPhase =
  | "idle"
  | "requesting_url"
  | "uploading_s3"
  | "confirming"
  | "success"
  | "error";

const STEP_LABELS: {
  id: "requesting_url" | "uploading_s3" | "confirming";
  title: string;
  detail: string;
}[] = [
  {
    id: "requesting_url",
    title: "1. Request presigned upload URL",
    detail: "Generates a 10-minute S3 PUT target for application/pdf.",
  },
  {
    id: "uploading_s3",
    title: "2. Upload PDF bytes directly to storage",
    detail: "Streams the PDF with Content-Type: application/pdf (no Bearer auth).",
  },
  {
    id: "confirming",
    title: "3. Confirm upload with library backend",
    detail: "Finalizes the s3Key association and marks PDF as ready.",
  },
];

export function UploadEbookDialog({
  open,
  onOpenChange,
  book,
  onUploaded,
}: UploadEbookDialogProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [phase, setPhase] = useState<UploadPhase>("idle");
  const [failedAt, setFailedAt] = useState<
    "requesting_url" | "uploading_s3" | "confirming" | null
  >(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [expiresInMinute, setExpiresInMinute] = useState<number | null>(null);

  if (!book) return null;

  const isEbook = book.type?.trim().toUpperCase() === "EBOOK";
  const isInFlight =
    phase === "requesting_url" ||
    phase === "uploading_s3" ||
    phase === "confirming";

  function resetDialogState() {
    setSelectedFile(null);
    setValidationError(null);
    setPhase("idle");
    setFailedAt(null);
    setErrorMessage(null);
    setExpiresInMinute(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function handleOpenChange(nextOpen: boolean) {
    if (isInFlight) return;
    if (!nextOpen) {
      resetDialogState();
    }
    onOpenChange(nextOpen);
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setSelectedFile(file);
    setErrorMessage(null);
    setFailedAt(null);
    setPhase("idle");

    if (!file) {
      setValidationError(null);
      return;
    }

    const error = validatePdfFile(file);
    setValidationError(error);
  }

  async function runUploadWorkflow() {
    if (!book || !isEbook) return;
    const fileError = validatePdfFile(selectedFile);
    if (fileError || !selectedFile) {
      setValidationError(fileError ?? "Please select a PDF file.");
      return;
    }

    setValidationError(null);
    setErrorMessage(null);
    setFailedAt(null);

    let currentStep: "requesting_url" | "uploading_s3" | "confirming" =
      "requesting_url";

    try {
      setPhase("requesting_url");
      const presigned = await booksService.getUploadUrl(book.id, {
        fileName: selectedFile.name,
        contentType: "application/pdf",
      });
      setExpiresInMinute(presigned.expiresInMinute);

      currentStep = "uploading_s3";
      setPhase("uploading_s3");
      await booksService.uploadPdfToS3(presigned.bookUrl, selectedFile);

      currentStep = "confirming";
      setPhase("confirming");
      const confirmedBook = await booksService.confirmUpload(
        book.id,
        presigned.s3Key
      );

      setPhase("success");
      toast.success(`PDF uploaded and confirmed for "${confirmedBook.title}".`);
      onUploaded(confirmedBook);
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : "Upload failed. Please request a fresh upload URL and try again.";
      setPhase("error");
      setFailedAt(currentStep);
      setErrorMessage(message);
      toast.error(message);
    }
  }

  function stepStatus(
    stepId: "requesting_url" | "uploading_s3" | "confirming"
  ): "pending" | "active" | "done" | "error" {
    const order = ["requesting_url", "uploading_s3", "confirming"] as const;
    const stepIndex = order.indexOf(stepId);

    if (phase === "success") return "done";
    if (phase === "idle") return "pending";

    if (phase === "error") {
      const failIndex = failedAt ? order.indexOf(failedAt) : 0;
      if (stepIndex < failIndex) return "done";
      if (stepIndex === failIndex) return "error";
      return "pending";
    }

    const activeIndex = order.indexOf(phase);
    if (stepIndex < activeIndex) return "done";
    if (stepIndex === activeIndex) return "active";
    return "pending";
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Upload Ebook PDF</DialogTitle>
          <DialogDescription>
            Attach a PDF to <strong className="text-foreground">{book.title}</strong>.
            Presigned upload URLs remain valid for{" "}
            {expiresInMinute ?? 10} minutes.
          </DialogDescription>
        </DialogHeader>

        {!isEbook ? (
          <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
            Only books with type <code>EBOOK</code> support PDF uploads. This
            title is configured as <code>{book.type ?? "UNKNOWN"}</code>.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="ebook-pdf-file">Select PDF File (.pdf)</Label>
              <Input
                ref={fileInputRef}
                id="ebook-pdf-file"
                type="file"
                accept=".pdf,application/pdf"
                disabled={isInFlight}
                onChange={handleFileChange}
              />
              {selectedFile ? (
                <p className="text-xs text-muted-foreground">
                  Selected: <strong>{selectedFile.name}</strong> (
                  {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB,{" "}
                  {selectedFile.type || "unknown MIME"})
                </p>
              ) : null}
              {validationError ? (
                <p className="text-xs font-medium text-destructive">
                  {validationError}
                </p>
              ) : null}
            </div>

            <div className="space-y-2 rounded-xl border border-border/80 bg-muted/25 p-3">
              {STEP_LABELS.map((step) => {
                const status = stepStatus(step.id);
                return (
                  <div
                    key={step.id}
                    className="flex items-start gap-2.5 rounded-lg p-1.5 text-xs"
                  >
                    <div className="mt-0.5 shrink-0">
                      {status === "active" ? (
                        <Loader2 className="size-4 animate-spin text-primary" />
                      ) : status === "done" ? (
                        <CheckCircle2 className="size-4 text-emerald-600" />
                      ) : status === "error" ? (
                        <AlertCircle className="size-4 text-destructive" />
                      ) : (
                        <span className="inline-block size-4 rounded-full border border-border bg-background" />
                      )}
                    </div>
                    <div className="space-y-0.5">
                      <p
                        className={`font-medium ${
                          status === "error"
                            ? "text-destructive"
                            : status === "done"
                              ? "text-foreground"
                              : "text-foreground/90"
                        }`}
                      >
                        {step.title}
                      </p>
                      <p className="text-muted-foreground">{step.detail}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {errorMessage ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            ) : null}

            {phase === "success" ? (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-300/70 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
                <CheckCircle2 className="size-4 shrink-0" />
                <span>
                  PDF uploaded and confirmed. Active borrowers can now read this
                  ebook.
                </span>
              </div>
            ) : null}
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isInFlight}
            onClick={() => handleOpenChange(false)}
          >
            {phase === "success" ? "Done" : "Cancel"}
          </Button>

          {isEbook && phase !== "success" ? (
            <Button
              type="button"
              disabled={!selectedFile || Boolean(validationError) || isInFlight}
              onClick={() => void runUploadWorkflow()}
            >
              {isInFlight ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Uploading...
                </>
              ) : phase === "error" ? (
                <>
                  <RefreshCw className="size-4" />
                  Request Fresh URL &amp; Retry
                </>
              ) : (
                <>
                  <FileUp className="size-4" />
                  Start 3-Step Upload
                </>
              )}
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
