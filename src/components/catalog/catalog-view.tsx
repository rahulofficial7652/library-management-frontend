"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  BookOpen,
  FilterX,
  RefreshCw,
  Search,
  ShieldCheck,
} from "lucide-react";
import { BookCard } from "@/components/catalog/book-card";
import { BookDetailDialog } from "@/components/catalog/book-detail-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { MAX_ACTIVE_BORROWS } from "@/contexts/borrow-context";
import { useAuth } from "@/hooks/use-auth";
import { useBooks } from "@/hooks/use-books";
import { useCategories } from "@/hooks/use-categories";
import { useMyBooks } from "@/hooks/use-my-books";
import type { BookResponseDTO } from "@/types/book";

type TypeFilter = "ALL" | "HARDCOVER" | "EBOOK";
type AvailabilityFilter = "ALL" | "AVAILABLE";

export function CatalogView() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") ?? "ALL";

  return (
    <CatalogContent key={initialCategory} initialCategory={initialCategory} />
  );
}

function CatalogContent({ initialCategory }: { initialCategory: string }) {
  const { isAuthenticated, isAdmin } = useAuth();
  const {
    books,
    isLoading: booksLoading,
    isRefreshing: booksRefreshing,
    error: booksError,
    refresh: refreshBooks,
    retry: retryBooks,
  } = useBooks();
  const {
    categories,
    isLoading: categoriesLoading,
    error: categoriesError,
    retry: retryCategories,
  } = useCategories();
  const {
    activeBookIds,
    activeCount,
    borrowingBookId,
    borrowBook,
  } = useMyBooks();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedType, setSelectedType] = useState<TypeFilter>("ALL");
  const [availability, setAvailability] = useState<AvailabilityFilter>("ALL");
  const [detailBookId, setDetailBookId] = useState<string | null>(null);

  const categoryOptions = useMemo(() => {
    const names = new Set(categories.map((cat) => cat.name));
    for (const book of books) {
      if (book.category) {
        names.add(book.category);
      }
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [categories, books]);

  const filteredBooks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return books.filter((book) => {
      if (
        selectedCategory !== "ALL" &&
        (book.category ?? "").toLowerCase() !== selectedCategory.toLowerCase()
      ) {
        return false;
      }

      if (
        selectedType !== "ALL" &&
        (book.type ?? "").toUpperCase() !== selectedType
      ) {
        return false;
      }

      if (availability === "AVAILABLE" && (book.availableCopies ?? 0) <= 0) {
        return false;
      }

      if (!query) return true;

      return (
        book.title.toLowerCase().includes(query) ||
        book.author.toLowerCase().includes(query) ||
        (book.category ?? "").toLowerCase().includes(query)
      );
    });
  }, [books, searchQuery, selectedCategory, selectedType, availability]);

  const detailBook = useMemo<BookResponseDTO | null>(() => {
    if (!detailBookId) return null;
    return books.find((b) => b.id === detailBookId) ?? null;
  }, [books, detailBookId]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    selectedCategory !== "ALL" ||
    selectedType !== "ALL" ||
    availability !== "ALL";

  function clearFilters() {
    setSearchQuery("");
    setSelectedCategory("ALL");
    setSelectedType("ALL");
    setAvailability("ALL");
  }

  async function handleBorrow(bookId: string) {
    const result = await borrowBook(bookId);
    if (result) {
      await refreshBooks();
    }
  }

  const totalCopiesCount = useMemo(
    () => books.reduce((sum, item) => sum + (item.availableCopies ?? 0), 0),
    [books]
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <section className="flex flex-col justify-between gap-4 border-b border-border/80 pb-6 md:flex-row md:items-end">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            <BookOpen className="size-3.5" />
            <span>Library Catalog</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Browse Books &amp; Ebooks
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Explore physical hardcover editions and digital ebooks across all
            library categories. Search and filtering run live against the full
            catalog.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAuthenticated ? (
            <Button variant="outline" size="sm" asChild>
              <Link href="/my-books">
                My Borrows: {activeCount}/{MAX_ACTIVE_BORROWS}
              </Link>
            </Button>
          ) : null}
          {isAdmin ? (
            <Button size="sm" asChild>
              <Link href="/admin">
                <ShieldCheck className="size-4" />
                Manage Catalog
              </Link>
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={booksRefreshing || booksLoading}
            onClick={() => refreshBooks()}
          >
            <RefreshCw
              className={`size-3.5 ${booksRefreshing ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        </div>
      </section>

      {isAuthenticated && activeCount >= MAX_ACTIVE_BORROWS ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300/70 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          <span>
            You currently have {activeCount} of {MAX_ACTIVE_BORROWS} active
            borrowed books. Return a book before borrowing another.
          </span>
          <Link
            href="/my-books"
            className="font-semibold underline underline-offset-4"
          >
            Manage My Books
          </Link>
        </div>
      ) : null}

      <section className="rounded-xl border border-border/80 bg-card p-4 shadow-2xs">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="space-y-1.5 md:col-span-5">
            <Label htmlFor="catalog-search" className="text-xs">
              Search title, author, or category
            </Label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="catalog-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by title, author, or category..."
                className="pl-8"
              />
            </div>
          </div>

          <div className="space-y-1.5 md:col-span-3">
            <Label htmlFor="catalog-category" className="text-xs">
              Category
            </Label>
            <Select
              value={selectedCategory}
              onValueChange={setSelectedCategory}
              disabled={categoriesLoading && categoryOptions.length === 0}
            >
              <SelectTrigger id="catalog-category" className="w-full">
                <SelectValue placeholder="All categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All categories</SelectItem>
                {categoryOptions.map((catName) => (
                  <SelectItem key={catName} value={catName}>
                    {catName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="catalog-type" className="text-xs">
              Format
            </Label>
            <Select
              value={selectedType}
              onValueChange={(value) => setSelectedType(value as TypeFilter)}
            >
              <SelectTrigger id="catalog-type" className="w-full">
                <SelectValue placeholder="All formats" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All formats</SelectItem>
                <SelectItem value="HARDCOVER">HARDCOVER</SelectItem>
                <SelectItem value="EBOOK">EBOOK</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="catalog-availability" className="text-xs">
              Availability
            </Label>
            <Select
              value={availability}
              onValueChange={(value) =>
                setAvailability(value as AvailabilityFilter)
              }
            >
              <SelectTrigger id="catalog-availability" className="w-full">
                <SelectValue placeholder="All copies" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All books</SelectItem>
                <SelectItem value="AVAILABLE">Available now</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3 text-xs text-muted-foreground">
          <div className="flex flex-wrap items-center gap-2">
            <span>
              Showing <strong className="text-foreground">{filteredBooks.length}</strong>{" "}
              of <strong className="text-foreground">{books.length}</strong>{" "}
              {books.length === 1 ? "title" : "titles"}
            </span>
            <span>·</span>
            <span>{totalCopiesCount} copies currently available</span>
            {selectedCategory !== "ALL" ? (
              <Badge variant="secondary">{selectedCategory}</Badge>
            ) : null}
            {selectedType !== "ALL" ? (
              <Badge variant="secondary">{selectedType}</Badge>
            ) : null}
          </div>

          {hasActiveFilters ? (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={clearFilters}
            >
              <FilterX className="size-3.5" />
              Clear filters
            </Button>
          ) : null}
        </div>
      </section>

      {categoriesError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 px-4 py-3 text-xs"
        >
          <span className="text-muted-foreground">
            Categories list could not be loaded ({categoriesError}). Book list
            filtering remains available.
          </span>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => retryCategories()}
          >
            Retry Categories
          </Button>
        </div>
      ) : null}

      {booksError ? (
        <div
          role="alert"
          className="flex flex-col items-start justify-between gap-4 rounded-xl border border-destructive/30 bg-destructive/5 p-6 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 size-5 shrink-0 text-destructive" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">
                Could not load the catalog
              </p>
              <p className="text-xs text-muted-foreground">{booksError}</p>
            </div>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => retryBooks()}>
            <RefreshCw className="size-3.5" />
            Try Again
          </Button>
        </div>
      ) : booksLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="space-y-4 rounded-xl border border-border/70 p-4"
            >
              <div className="flex justify-between">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-5 w-20" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
              <Skeleton className="h-14 w-full rounded-lg" />
              <div className="flex gap-2">
                <Skeleton className="h-8 w-20" />
                <Skeleton className="h-8 flex-1" />
              </div>
            </div>
          ))}
        </div>
      ) : books.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-16 text-center">
          <BookOpen className="mb-3 size-8 text-muted-foreground" />
          <h2 className="text-base font-semibold">The catalog is empty</h2>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            No books have been added to the library yet.
          </p>
          {isAdmin ? (
            <Button size="sm" className="mt-4" asChild>
              <Link href="/admin">Add First Book</Link>
            </Button>
          ) : null}
        </div>
      ) : filteredBooks.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-16 text-center">
          <Search className="mb-3 size-8 text-muted-foreground" />
          <h2 className="text-base font-semibold">No matching books</h2>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            No titles matched your current search or filter criteria.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={clearFilters}
          >
            <FilterX className="size-3.5" />
            Clear all filters
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredBooks.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              isAuthenticated={isAuthenticated}
              isBorrowedByUser={activeBookIds.has(book.id)}
              activeBorrowsCount={activeCount}
              isBorrowing={borrowingBookId === book.id}
              onBorrow={handleBorrow}
              onSelectDetails={(selected) => setDetailBookId(selected.id)}
            />
          ))}
        </div>
      )}

      <BookDetailDialog
        book={detailBook}
        open={Boolean(detailBook)}
        onOpenChange={(open) => {
          if (!open) setDetailBookId(null);
        }}
        isAuthenticated={isAuthenticated}
        isBorrowedByUser={detailBook ? activeBookIds.has(detailBook.id) : false}
        activeBorrowsCount={activeCount}
        isBorrowing={detailBook ? borrowingBookId === detailBook.id : false}
        onBorrow={handleBorrow}
      />
    </div>
  );
}
