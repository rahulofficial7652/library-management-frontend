"use client";

import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  Eye,
  FileText,
  Loader2,
  LogIn,
} from "lucide-react";
import { BookTypeBadge } from "@/components/catalog/book-type-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { MAX_ACTIVE_BORROWS } from "@/contexts/borrow-context";
import type { BookResponseDTO } from "@/types/book";

interface BookCardProps {
  book: BookResponseDTO;
  isAuthenticated: boolean;
  isBorrowedByUser: boolean;
  activeBorrowsCount: number;
  isBorrowing: boolean;
  onBorrow: (bookId: string) => void;
  onSelectDetails: (book: BookResponseDTO) => void;
}

export function BookCard({
  book,
  isAuthenticated,
  isBorrowedByUser,
  activeBorrowsCount,
  isBorrowing,
  onBorrow,
  onSelectDetails,
}: BookCardProps) {
  const available = book.availableCopies ?? 0;
  const total = book.totalCopies ?? 0;
  const isAvailable = available > 0;
  const isEbook = book.type?.toUpperCase() === "EBOOK";
  const hasReachedLimit = activeBorrowsCount >= MAX_ACTIVE_BORROWS;

  return (
    <Card className="flex h-full flex-col justify-between transition-colors hover:border-foreground/25">
      <CardHeader className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <BookTypeBadge type={book.type} hasPdf={book.hasPdf} />
          {book.category ? (
            <Badge variant="outline" className="max-w-36 truncate font-normal">
              {book.category}
            </Badge>
          ) : (
            <Badge variant="outline" className="font-normal text-muted-foreground">
              Uncategorized
            </Badge>
          )}
        </div>

        <div className="space-y-1">
          <CardTitle className="line-clamp-2 text-base leading-snug">
            {book.title}
          </CardTitle>
          <p className="text-sm text-muted-foreground">by {book.author}</p>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 text-xs text-muted-foreground">
        <div className="grid grid-cols-3 gap-2 rounded-lg border border-border/70 bg-muted/30 p-2.5">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground/80">
              Price
            </p>
            <p className="mt-0.5 text-sm font-medium text-foreground">
              {book.price}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground/80">
              Length
            </p>
            <p className="mt-0.5 text-sm font-medium text-foreground">
              {book.length} pp
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground/80">
              Copies
            </p>
            <p className="mt-0.5 text-sm font-medium text-foreground">
              {available}/{total}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span
            className={
              isAvailable
                ? "font-medium text-emerald-700 dark:text-emerald-400"
                : "font-medium text-amber-700 dark:text-amber-400"
            }
          >
            {isAvailable
              ? `${available} ${available === 1 ? "copy" : "copies"} available`
              : "No copies available"}
          </span>

          {isEbook ? (
            <span className="inline-flex items-center gap-1">
              <FileText className="size-3.5" />
              {book.hasPdf ? "PDF uploaded" : "PDF pending"}
            </span>
          ) : null}
        </div>
      </CardContent>

      <CardFooter className="flex items-center gap-2 border-t border-border/60 pt-4">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onSelectDetails(book)}
        >
          <Eye className="size-3.5" />
          Details
        </Button>

        {!isAuthenticated ? (
          <Button size="sm" className="flex-1" asChild>
            <Link href="/login">
              <LogIn className="size-3.5" />
              Sign in to Borrow
            </Link>
          </Button>
        ) : isBorrowedByUser ? (
          isEbook && book.hasPdf ? (
            <Button size="sm" variant="secondary" className="flex-1" asChild>
              <Link href={`/books/${book.id}/read`}>
                <BookOpen className="size-3.5" />
                Read Ebook
              </Link>
            </Button>
          ) : (
            <Button size="sm" variant="secondary" className="flex-1" asChild>
              <Link href="/my-books">
                <CheckCircle2 className="size-3.5" />
                Borrowed
              </Link>
            </Button>
          )
        ) : !isAvailable ? (
          <Button size="sm" className="flex-1" disabled>
            Unavailable
          </Button>
        ) : hasReachedLimit ? (
          <Button
            size="sm"
            className="flex-1"
            disabled
            title="Maximum of 5 active borrows reached"
          >
            Limit Reached (5/5)
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            className="flex-1"
            disabled={isBorrowing}
            onClick={() => onBorrow(book.id)}
          >
            {isBorrowing ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                Borrowing...
              </>
            ) : (
              "Borrow Book"
            )}
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
