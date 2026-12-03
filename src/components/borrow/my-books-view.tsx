"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  BookMarked,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Loader2,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MAX_ACTIVE_BORROWS } from "@/contexts/borrow-context";
import { useBooks } from "@/hooks/use-books";
import { useMyBooks } from "@/hooks/use-my-books";
import {
  formatLocalDateTime,
  getOverdueDays,
  isBorrowOverdue,
} from "@/lib/date";
import type { BookResponseDTO } from "@/types/book";
import type { BorrowResponseDTO } from "@/types/borrow";

export function MyBooksView() {
  const {
    activeBorrows,
    returnedBorrows,
    activeCount,
    isLoading,
    error,
    returningBorrowId,
    refresh,
    returnBook,
  } = useMyBooks();
  const { books, refresh: refreshBooks } = useBooks();

  const [pendingReturn, setPendingReturn] = useState<BorrowResponseDTO | null>(
    null
  );

  const booksById = useMemo(() => {
    const map = new Map<string, BookResponseDTO>();
    for (const book of books) {
      map.set(book.id, book);
    }
    return map;
  }, [books]);

  const overdueCount = useMemo(
    () => activeBorrows.filter((record) => isBorrowOverdue(record)).length,
    [activeBorrows]
  );

  async function handleConfirmReturn() {
    if (!pendingReturn) return;
    const target = pendingReturn;
    setPendingReturn(null);
    const result = await returnBook(target.borrowId);
    if (result) {
      await refreshBooks();
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <section className="flex flex-col justify-between gap-4 border-b border-border/80 pb-6 md:flex-row md:items-end">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            <BookMarked className="size-3.5" />
            <span>Member Dashboard</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            My Borrowed Books
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Track active loans, read borrowed ebooks, return titles, and review
            your complete borrowing history.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href="/">Browse Catalog</Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isLoading}
            onClick={() => refresh()}
          >
            <RefreshCw
              className={`size-3.5 ${isLoading ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Active Borrows</CardDescription>
            <CardTitle className="text-2xl">
              {activeCount} / {MAX_ACTIVE_BORROWS}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Maximum {MAX_ACTIVE_BORROWS} simultaneous issued titles per member.
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Overdue Loans</CardDescription>
            <CardTitle
              className={`text-2xl ${
                overdueCount > 0 ? "text-destructive" : ""
              }`}
            >
              {overdueCount}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Derived by comparing local due date/time against current time.
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Returned History</CardDescription>
            <CardTitle className="text-2xl">{returnedBorrows.length}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Total completed borrowing records on your account.
          </CardContent>
        </Card>
      </section>

      {error ? (
        <div
          role="alert"
          className="flex flex-col items-start justify-between gap-4 rounded-xl border border-destructive/30 bg-destructive/5 p-6 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 size-5 shrink-0 text-destructive" />
            <div className="space-y-1">
              <p className="text-sm font-medium">
                Could not load your borrowing records
              </p>
              <p className="text-xs text-muted-foreground">{error}</p>
            </div>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => refresh()}>
            <RefreshCw className="size-3.5" />
            Try Again
          </Button>
        </div>
      ) : null}

      <Tabs defaultValue="active" className="space-y-4">
        <TabsList>
          <TabsTrigger value="active">
            Active Borrows ({activeBorrows.length})
          </TabsTrigger>
          <TabsTrigger value="history">
            History ({returnedBorrows.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="space-y-4">
          {isLoading ? (
            <div className="grid gap-4 md:grid-cols-2">
              <Skeleton className="h-44 rounded-xl" />
              <Skeleton className="h-44 rounded-xl" />
            </div>
          ) : activeBorrows.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-14 text-center">
              <BookMarked className="mb-3 size-8 text-muted-foreground" />
              <h2 className="text-base font-semibold">No active borrows</h2>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                You do not currently have any books checked out.
              </p>
              <Button size="sm" className="mt-4" asChild>
                <Link href="/">Find a Book to Borrow</Link>
              </Button>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {activeBorrows.map((record) => {
                const overdue = isBorrowOverdue(record);
                const overdueDays = overdue ? getOverdueDays(record.dueDate) : 0;
                const catalogBook = booksById.get(record.bookId);
                const isEbook = catalogBook?.type?.toUpperCase() === "EBOOK";
                const canRead = isEbook && catalogBook?.hasPdf;
                const isReturning = returningBorrowId === record.borrowId;

                return (
                  <Card
                    key={record.borrowId}
                    className={
                      overdue
                        ? "border-destructive/40 bg-destructive/[0.02]"
                        : undefined
                    }
                  >
                    <CardHeader className="space-y-2 pb-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="default">ISSUED</Badge>
                          {overdue ? (
                            <Badge variant="destructive">
                              <AlertTriangle className="size-3" />
                              Overdue ({overdueDays}{" "}
                              {overdueDays === 1 ? "day" : "days"})
                            </Badge>
                          ) : null}
                          {catalogBook?.type ? (
                            <Badge variant="outline">{catalogBook.type}</Badge>
                          ) : null}
                        </div>
                      </div>
                      <CardTitle className="text-base leading-snug">
                        {record.bookTitle}
                      </CardTitle>
                      {catalogBook?.author ? (
                        <CardDescription>by {catalogBook.author}</CardDescription>
                      ) : null}
                    </CardHeader>

                    <CardContent className="space-y-4">
                      <dl className="grid grid-cols-2 gap-3 rounded-lg border border-border/70 bg-muted/30 p-3 text-xs">
                        <div>
                          <dt className="text-muted-foreground">Issued</dt>
                          <dd className="mt-0.5 font-medium text-foreground">
                            {formatLocalDateTime(record.issueAt)}
                          </dd>
                        </div>
                        <div>
                          <dt className="flex items-center gap-1 text-muted-foreground">
                            <CalendarClock className="size-3" />
                            <span>Due Date</span>
                          </dt>
                          <dd
                            className={`mt-0.5 font-medium ${
                              overdue ? "text-destructive" : "text-foreground"
                            }`}
                          >
                            {formatLocalDateTime(record.dueDate)}
                          </dd>
                        </div>
                      </dl>

                      <div className="flex flex-wrap items-center justify-end gap-2">
                        {canRead ? (
                          <Button variant="secondary" size="sm" asChild>
                            <Link href={`/books/${record.bookId}/read`}>
                              <BookOpen className="size-3.5" />
                              Read Ebook
                            </Link>
                          </Button>
                        ) : isEbook ? (
                          <span className="mr-auto text-xs text-muted-foreground">
                            Ebook PDF has not been uploaded yet.
                          </span>
                        ) : null}

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isReturning}
                          onClick={() => setPendingReturn(record)}
                        >
                          {isReturning ? (
                            <>
                              <Loader2 className="size-3.5 animate-spin" />
                              Returning...
                            </>
                          ) : (
                            <>
                              <RotateCcw className="size-3.5" />
                              Return Book
                            </>
                          )}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="history">
          {isLoading ? (
            <Skeleton className="h-56 w-full rounded-xl" />
          ) : returnedBorrows.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-14 text-center">
              <CheckCircle2 className="mb-3 size-8 text-muted-foreground" />
              <h2 className="text-base font-semibold">No returned books yet</h2>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Completed borrows will appear here once you return a book.
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-border/80 bg-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Book Title</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Issued</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Returned</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {returnedBorrows.map((record) => (
                    <TableRow key={record.borrowId}>
                      <TableCell className="font-medium">
                        {record.bookTitle}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">RETURNED</Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatLocalDateTime(record.issueAt)}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatLocalDateTime(record.dueDate)}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatLocalDateTime(record.returnAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>

      <AlertDialog
        open={Boolean(pendingReturn)}
        onOpenChange={(open) => {
          if (!open) setPendingReturn(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Return borrowed book?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to return{" "}
              <strong className="text-foreground">
                {pendingReturn?.bookTitle}
              </strong>
              ? If it is an ebook, your reading access will end upon return.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmReturn}>
              Confirm Return
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
