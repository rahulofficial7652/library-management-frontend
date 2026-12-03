import type { BorrowResponseDTO } from "@/types/borrow";

const LOCAL_DATE_TIME_REGEX =
  /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?)?$/;

/**
 * Parses Java LocalDateTime strings (no explicit timezone offset) strictly in
 * the browser's local time zone, while still respecting explicit Z/offset values.
 */
export function parseLocalDateTime(
  value: string | null | undefined
): Date | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  if (/[Zz]$|[+-]\d{2}:?\d{2}$/.test(trimmed)) {
    const parsed = new Date(trimmed);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const match = LOCAL_DATE_TIME_REGEX.exec(trimmed);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    const hour = match[4] ? Number(match[4]) : 0;
    const minute = match[5] ? Number(match[5]) : 0;
    const second = match[6] ? Number(match[6]) : 0;
    const ms = match[7] ? Number(match[7].slice(0, 3).padEnd(3, "0")) : 0;

    const date = new Date(year, month, day, hour, minute, second, ms);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const fallback = new Date(trimmed);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

export function formatLocalDate(value: string | null | undefined): string {
  const date = parseLocalDateTime(value);
  if (!date) return "—";
  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

export function formatLocalDateTime(value: string | null | undefined): string {
  const date = parseLocalDateTime(value);
  if (!date) return "—";
  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function isBorrowOverdue(
  record: Pick<BorrowResponseDTO, "status" | "dueDate">,
  now: Date = new Date()
): boolean {
  if (record.status !== "ISSUED") {
    return false;
  }
  const due = parseLocalDateTime(record.dueDate);
  if (!due) return false;
  return now.getTime() > due.getTime();
}

export function getOverdueDays(
  dueDate: string,
  now: Date = new Date()
): number {
  const due = parseLocalDateTime(dueDate);
  if (!due) return 0;
  const diffMs = now.getTime() - due.getTime();
  if (diffMs <= 0) return 0;
  return Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}
