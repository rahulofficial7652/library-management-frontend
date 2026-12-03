"use client";

import Link from "next/link";
import { BookOpen, CheckCircle2, Loader2, LogIn } from "lucide-react";
import { BookTypeBadge } from "@/components/catalog/book-type-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MAX_ACTIVE_BORROWS } from "@/contexts/borrow-context";
import { formatLocalDateTime } from "@/lib/date";
import type { BookResponseDTO } from "@/types/book";

interface BookDetailDialogProps {
  book: BookResponseDTO | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isAuthenticated: boolean;
  isBorrowedByUser: boolean;
  activeBorrowsCount: number;
  isBorrowing: boolean;
  onBorrow: (bookId: string) => void;
}

export function BookDetailDialog({
  book,
  open,
  onOpenChange,
  isAuthenticated,
  isBorrowedByUser,
  activeBorrowsCount,
  isBorrowing,
  onBorrow,
}: BookDetailDialogProps) {
  if (!book) return null;

  const available = book.availableCopies ?? 0;
  const total = book.totalCopies ?? 0;
  const isAvailable = available > 0;
  const isEbook = book.type?.toUpperCase() === "EBOOK";
  const hasReachedLimit = activeBorrowsCount >= MAX_ACTIVE_BORROWS;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <BookTypeBadge
              type={book.type}
              hasPdf={book.hasPdf}
              showFormatLabel
            />
            {book.category ? (
              <Badge variant="outline">{book.category}</Badge>
            ) : null}
          </div>
          <DialogTitle className="text-xl leading-snug">
            {book.title}
          </DialogTitle>
          <DialogDescription>by {book.author}</DialogDescription>
        </DialogHeader>

        <dl className="grid grid-cols-2 gap-3 rounded-lg border border-border/80 bg-muted/30 p-4 text-sm">
          <div>
            <dt className="text-xs text-muted-foreground">Format</dt>
            <dd className="font-medium">
              {book.type === "HARDCOVER"
                ? "HARDCOVER (Physical)"
                : book.type === "EBOOK"
                  ? "EBOOK (Digital)"
                  : (book.type ?? "—")}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Category</dt>
            <dd className="font-medium">{book.category ?? "Uncategorized"}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Price</dt>
            <dd className="font-medium">{book.price}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Length</dt>
            <dd className="font-medium">{book.length} pages</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Copies Available</dt>
            <dd className="font-medium">
              {available} of {total}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Ebook PDF</dt>
            <dd className="font-medium">
              {isEbook
                ? book.hasPdf
                  ? "Available to active borrowers"
                  : "Not uploaded yet"
                : "Not applicable (Hardcover)"}
            </dd>
          </div>
          <div className="col-span-2">
            <dt className="text-xs text-muted-foreground">Added to Catalog</dt>
            <dd className="font-medium">{formatLocalDateTime(book.createdAt)}</dd>
          </div>
        </dl>

        <DialogFooter className="gap-2 sm:justify-between">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>

          {!isAuthenticated ? (
            <Button asChild>
              <Link href="/login">
                <LogIn className="size-4" />
                Sign in to Borrow
              </Link>
            </Button>
          ) : isBorrowedByUser ? (
            isEbook && book.hasPdf ? (
              <Button asChild>
                <Link href={`/books/${book.id}/read`}>
                  <BookOpen className="size-4" />
                  Read Ebook
                </Link>
              </Button>
            ) : (
              <Button variant="secondary" asChild>
                <Link href="/my-books">
                  <CheckCircle2 className="size-4" />
                  View in My Books
                </Link>
              </Button>
            )
          ) : !isAvailable ? (
            <Button disabled>Unavailable (0 Copies Left)</Button>
          ) : hasReachedLimit ? (
            <Button disabled>Borrow Limit Reached (5/5)</Button>
          ) : (
            <Button
              disabled={isBorrowing}
              onClick={() => onBorrow(book.id)}
            >
              {isBorrowing ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Borrowing...
                </>
              ) : (
                "Borrow Book"
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
