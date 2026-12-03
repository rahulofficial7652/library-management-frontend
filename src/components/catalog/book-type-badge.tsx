import { Book, FileText, Tablet } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface BookTypeBadgeProps {
  type: string | null;
  hasPdf?: boolean;
  showFormatLabel?: boolean;
}

export function BookTypeBadge({
  type,
  hasPdf = false,
  showFormatLabel = false,
}: BookTypeBadgeProps) {
  const normalized = type?.trim().toUpperCase();

  if (normalized === "EBOOK") {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge
          variant="secondary"
          className="border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-900/60 dark:bg-sky-950/60 dark:text-sky-300"
        >
          <Tablet className="size-3" />
          <span>{showFormatLabel ? "EBOOK · Digital" : "EBOOK"}</span>
        </Badge>
        {hasPdf ? (
          <Badge
            variant="outline"
            className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300"
          >
            <FileText className="size-3" />
            <span>PDF Ready</span>
          </Badge>
        ) : null}
      </div>
    );
  }

  if (normalized === "HARDCOVER") {
    return (
      <Badge variant="secondary">
        <Book className="size-3" />
        <span>{showFormatLabel ? "HARDCOVER · Physical" : "HARDCOVER"}</span>
      </Badge>
    );
  }

  return (
    <Badge variant="outline">
      <span>{type || "UNKNOWN"}</span>
    </Badge>
  );
}
