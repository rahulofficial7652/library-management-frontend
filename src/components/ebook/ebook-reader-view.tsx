"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Clock,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useBooks } from "@/hooks/use-books";
import { booksService } from "@/services/books.service";
import { ApiClientError } from "@/types/api";
import type { BookPresignedUrlResponseDTO } from "@/types/book";

interface EbookReaderViewProps {
  bookId: string;
}

export function EbookReaderView({ bookId }: EbookReaderViewProps) {
  const { books } = useBooks();
  const [readData, setReadData] = useState<BookPresignedUrlResponseDTO | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<{
    statusCode: number;
    message: string;
  } | null>(null);

  const bookMeta = books.find((item) => item.id === bookId);

  async function refreshPresignedUrl() {
    setIsLoading(true);
    setError(null);
    setReadData(null);

    try {
      const result = await booksService.readBook(bookId);
      setReadData(result);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError({
          statusCode: err.statusCode,
          message: err.message,
        });
      } else {
        setError({
          statusCode: 0,
          message: "Unable to open this ebook right now.",
        });
      }
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();

    booksService
      .readBook(bookId, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setReadData(result);
          setError(null);
        }
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        if (err instanceof ApiClientError) {
          setError({
            statusCode: err.statusCode,
            message: err.message,
          });
        } else {
          setError({
            statusCode: 0,
            message: "Unable to open this ebook right now.",
          });
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    // Clear ephemeral presigned URL from React state when navigating away.
    return () => {
      controller.abort();
      setReadData(null);
    };
  }, [bookId]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-border/80 pb-5 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Link
              href="/my-books"
              className="inline-flex items-center gap-1 hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" />
              Back to My Books
            </Link>
            <span>·</span>
            <span>Ebook Reader</span>
          </div>
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
            {bookMeta?.title ?? "Digital Ebook Reader"}
          </h1>
          {bookMeta?.author ? (
            <p className="text-sm text-muted-foreground">
              by {bookMeta.author}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {readData ? (
            <>
              <Badge variant="outline" className="gap-1.5 py-1">
                <Clock className="size-3.5 text-muted-foreground" />
                <span>Link expires in {readData.expiresInMinute} min</span>
              </Badge>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isLoading}
                onClick={() => void refreshPresignedUrl()}
              >
                <RefreshCw
                  className={`size-3.5 ${isLoading ? "animate-spin" : ""}`}
                />
                Refresh Link
              </Button>
              <Button size="sm" asChild>
                <a
                  href={readData.bookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink className="size-3.5" />
                  Open PDF in New Tab
                </a>
              </Button>
            </>
          ) : null}
        </div>
      </div>

      {isLoading ? (
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-72" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-[65vh] w-full rounded-lg" />
          </CardContent>
        </Card>
      ) : error ? (
        <Card className="mx-auto max-w-xl">
          <CardHeader>
            <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
              <AlertCircle className="size-5" />
            </div>
            <CardTitle>
              {error.statusCode === 403
                ? "Active borrow required to read"
                : error.statusCode === 404
                  ? "Ebook PDF not available"
                  : "Unable to load ebook"}
            </CardTitle>
            <CardDescription>{error.message}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => void refreshPresignedUrl()}
            >
              <RefreshCw className="size-3.5" />
              Try Again
            </Button>
            <Button asChild>
              <Link href="/my-books">Go to My Books</Link>
            </Button>
            <Button variant="ghost" asChild>
              <Link href="/">Browse Catalog</Link>
            </Button>
          </CardContent>
        </Card>
      ) : readData ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-muted/30 px-4 py-2.5 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <BookOpen className="size-3.5" />
              Viewing temporary signed PDF stream (active borrow verified).
            </span>
            <span>
              If inline preview is blocked by browser or storage headers, use{" "}
              <a
                href={readData.bookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-foreground underline underline-offset-4"
              >
                Open PDF in New Tab
              </a>
              .
            </span>
          </div>

          <div className="overflow-hidden rounded-xl border border-border bg-muted/20">
            <iframe
              src={readData.bookUrl}
              title={bookMeta?.title ? `${bookMeta.title} PDF` : "Ebook PDF"}
              className="h-[75vh] w-full"
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
