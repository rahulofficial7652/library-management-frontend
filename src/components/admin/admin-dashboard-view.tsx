"use client";

import React, { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  BookPlus,
  FileUp,
  FolderPlus,
  Loader2,
  MoreHorizontal,
  Pencil,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { BookFormDialog } from "@/components/admin/book-form-dialog";
import { CategoryFormDialog } from "@/components/admin/category-form-dialog";
import { UploadEbookDialog } from "@/components/admin/upload-ebook-dialog";
import { BookTypeBadge } from "@/components/catalog/book-type-badge";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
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
import { useBooks } from "@/hooks/use-books";
import { useCategories } from "@/hooks/use-categories";
import { formatLocalDate } from "@/lib/date";
import { booksService } from "@/services/books.service";
import { categoriesService } from "@/services/categories.service";
import { ApiClientError } from "@/types/api";
import type { BookResponseDTO } from "@/types/book";
import type { CategoriesResponseDTO } from "@/types/category";

export function AdminDashboardView() {
  const searchParams = useSearchParams();
  const initialTab =
    searchParams.get("tab") === "categories" ? "categories" : "books";

  const {
    books,
    setBooks,
    isLoading: booksLoading,
    isRefreshing: booksRefreshing,
    error: booksError,
    refresh: refreshBooks,
    retry: retryBooks,
  } = useBooks();
  const {
    categories,
    setCategories,
    isLoading: categoriesLoading,
    isRefreshing: categoriesRefreshing,
    error: categoriesError,
    refresh: refreshCategories,
    retry: retryCategories,
  } = useCategories();

  const [activeTab, setActiveTab] = useState(initialTab);
  const [bookSearch, setBookSearch] = useState("");
  const [categorySearch, setCategorySearch] = useState("");

  const [bookDialogOpen, setBookDialogOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<BookResponseDTO | null>(null);

  const [uploadBook, setUploadBook] = useState<BookResponseDTO | null>(null);
  const [deletingBook, setDeletingBook] = useState<BookResponseDTO | null>(null);
  const [isDeletingBook, setIsDeletingBook] = useState(false);

  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] =
    useState<CategoriesResponseDTO | null>(null);
  const [deletingCategory, setDeletingCategory] =
    useState<CategoriesResponseDTO | null>(null);
  const [isDeletingCategory, setIsDeletingCategory] = useState(false);

  const metrics = useMemo(() => {
    const totalTitles = books.length;
    const totalCopies = books.reduce((sum, b) => sum + (b.totalCopies ?? 0), 0);
    const availableCopies = books.reduce(
      (sum, b) => sum + (b.availableCopies ?? 0),
      0
    );
    const ebooks = books.filter((b) => b.type?.toUpperCase() === "EBOOK");
    const ebooksWithPdf = ebooks.filter((b) => b.hasPdf).length;
    return {
      totalTitles,
      totalCopies,
      availableCopies,
      ebooksCount: ebooks.length,
      ebooksWithPdf,
      categoriesCount: categories.length,
    };
  }, [books, categories]);

  const bookCountByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const book of books) {
      if (book.category) {
        const key = book.category.trim().toLowerCase();
        map.set(key, (map.get(key) ?? 0) + 1);
      }
    }
    return map;
  }, [books]);

  const filteredBooks = useMemo(() => {
    const q = bookSearch.trim().toLowerCase();
    if (!q) return books;
    return books.filter(
      (book) =>
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q) ||
        (book.category ?? "").toLowerCase().includes(q) ||
        (book.type ?? "").toLowerCase().includes(q)
    );
  }, [books, bookSearch]);

  const filteredCategories = useMemo(() => {
    const q = categorySearch.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (cat) =>
        cat.name.toLowerCase().includes(q) ||
        (cat.description ?? "").toLowerCase().includes(q)
    );
  }, [categories, categorySearch]);

  function handleBookSaved(saved: BookResponseDTO) {
    setBooks((prev) => {
      const exists = prev.some((item) => item.id === saved.id);
      if (exists) {
        return prev.map((item) => (item.id === saved.id ? saved : item));
      }
      return [saved, ...prev];
    });
  }

  function handleCategorySaved(saved: CategoriesResponseDTO) {
    setCategories((prev) => {
      const exists = prev.some((item) => item.id === saved.id);
      if (exists) {
        return prev.map((item) => (item.id === saved.id ? saved : item));
      }
      return [saved, ...prev];
    });
  }

  async function confirmDeleteBook() {
    if (!deletingBook || isDeletingBook) return;
    setIsDeletingBook(true);
    try {
      const message = await booksService.deleteBook(deletingBook.id);
      setBooks((prev) => prev.filter((item) => item.id !== deletingBook.id));
      toast.success(message || `Deleted "${deletingBook.title}".`);
      setDeletingBook(null);
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : "Unable to delete this book.";
      toast.error(message);
    } finally {
      setIsDeletingBook(false);
    }
  }

  async function confirmDeleteCategory() {
    if (!deletingCategory || isDeletingCategory) return;
    setIsDeletingCategory(true);
    try {
      const message = await categoriesService.deleteCategory(
        deletingCategory.id
      );
      setCategories((prev) =>
        prev.filter((item) => item.id !== deletingCategory.id)
      );
      toast.success(message || `Deleted category "${deletingCategory.name}".`);
      setDeletingCategory(null);
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : "Unable to delete this category.";
      toast.error(message);
    } finally {
      setIsDeletingCategory(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <section className="flex flex-col justify-between gap-4 border-b border-border/80 pb-6 md:flex-row md:items-end">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            <ShieldCheck className="size-3.5" />
            <span>Admin Console</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Catalog &amp; Category Management
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Manage books, inventory copy counts, ebook PDF attachments, and
            subject categories. Server permissions remain authoritative on all
            mutations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={booksRefreshing || categoriesRefreshing}
            onClick={() => {
              void refreshBooks();
              void refreshCategories();
            }}
          >
            <RefreshCw
              className={`size-3.5 ${
                booksRefreshing || categoriesRefreshing ? "animate-spin" : ""
              }`}
            />
            Refresh Data
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setEditingCategory(null);
              setCategoryDialogOpen(true);
            }}
          >
            <FolderPlus className="size-4" />
            Add Category
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setEditingBook(null);
              setBookDialogOpen(true);
            }}
          >
            <BookPlus className="size-4" />
            Add Book
          </Button>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Catalog Titles</CardDescription>
            <CardTitle className="text-2xl">{metrics.totalTitles}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Total books returned from catalog.
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Copy Inventory</CardDescription>
            <CardTitle className="text-2xl">
              {metrics.availableCopies} / {metrics.totalCopies}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Available copies vs. total registered copies.
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Ebooks &amp; PDFs</CardDescription>
            <CardTitle className="text-2xl">
              {metrics.ebooksWithPdf} / {metrics.ebooksCount}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            EBOOK titles with confirmed PDF files.
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Active Categories</CardDescription>
            <CardTitle className="text-2xl">
              {metrics.categoriesCount}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Available categories for book classification.
          </CardContent>
        </Card>
      </section>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="books">Books ({books.length})</TabsTrigger>
          <TabsTrigger value="categories">
            Categories ({categories.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="books" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={bookSearch}
                onChange={(e) => setBookSearch(e.target.value)}
                placeholder="Filter books by title, author, category..."
                className="pl-8"
              />
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setEditingBook(null);
                setBookDialogOpen(true);
              }}
            >
              <BookPlus className="size-4" />
              New Book
            </Button>
          </div>

          {booksError ? (
            <div
              role="alert"
              className="flex flex-col items-start justify-between gap-4 rounded-xl border border-destructive/30 bg-destructive/5 p-6 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 size-5 shrink-0 text-destructive" />
                <div className="space-y-1">
                  <p className="text-sm font-medium">Failed to load books</p>
                  <p className="text-xs text-muted-foreground">{booksError}</p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => retryBooks()}
              >
                <RefreshCw className="size-3.5" />
                Retry
              </Button>
            </div>
          ) : booksLoading ? (
            <Skeleton className="h-72 w-full rounded-xl" />
          ) : filteredBooks.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-14 text-center">
              <p className="text-sm font-semibold">
                {books.length === 0
                  ? "No books in catalog yet"
                  : "No books match your filter"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {books.length === 0
                  ? "Add your first book once a category exists."
                  : "Adjust or clear the search filter."}
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-border/80 bg-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Book</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Format / PDF</TableHead>
                    <TableHead>Price &amp; Length</TableHead>
                    <TableHead>Copies</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredBooks.map((book) => {
                    const isEbook = book.type?.toUpperCase() === "EBOOK";
                    const available = book.availableCopies ?? 0;
                    const total = book.totalCopies ?? 0;
                    const issued = Math.max(0, total - available);

                    return (
                      <TableRow key={book.id}>
                        <TableCell className="max-w-xs">
                          <p className="truncate font-medium">{book.title}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {book.author}
                          </p>
                        </TableCell>
                        <TableCell>
                          {book.category ? (
                            <Badge variant="outline">{book.category}</Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              —
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          <BookTypeBadge
                            type={book.type}
                            hasPdf={book.hasPdf}
                          />
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          <span>Price: {book.price}</span>
                          <span className="mx-1.5">·</span>
                          <span>{book.length} pp</span>
                        </TableCell>
                        <TableCell className="text-xs">
                          <span className="font-medium">
                            {available} / {total}
                          </span>
                          {issued > 0 ? (
                            <span className="ml-1.5 text-muted-foreground">
                              ({issued} issued)
                            </span>
                          ) : null}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            {isEbook ? (
                              <Button
                                type="button"
                                variant="outline"
                                size="xs"
                                onClick={() => setUploadBook(book)}
                              >
                                <FileUp className="size-3" />
                                {book.hasPdf ? "Replace PDF" : "Upload PDF"}
                              </Button>
                            ) : null}

                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label={`Actions for ${book.title}`}
                                >
                                  <MoreHorizontal className="size-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onClick={() => {
                                    setEditingBook(book);
                                    setBookDialogOpen(true);
                                  }}
                                >
                                  <Pencil className="size-4" />
                                  <span>Edit Book</span>
                                </DropdownMenuItem>
                                {isEbook ? (
                                  <DropdownMenuItem
                                    onClick={() => setUploadBook(book)}
                                  >
                                    <FileUp className="size-4" />
                                    <span>
                                      {book.hasPdf
                                        ? "Replace Ebook PDF"
                                        : "Upload Ebook PDF"}
                                    </span>
                                  </DropdownMenuItem>
                                ) : null}
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  variant="destructive"
                                  onClick={() => setDeletingBook(book)}
                                >
                                  <Trash2 className="size-4" />
                                  <span>Delete Book</span>
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="categories" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={categorySearch}
                onChange={(e) => setCategorySearch(e.target.value)}
                placeholder="Filter categories by name or description..."
                className="pl-8"
              />
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setEditingCategory(null);
                setCategoryDialogOpen(true);
              }}
            >
              <FolderPlus className="size-4" />
              New Category
            </Button>
          </div>

          {categoriesError ? (
            <div
              role="alert"
              className="flex flex-col items-start justify-between gap-4 rounded-xl border border-destructive/30 bg-destructive/5 p-6 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 size-5 shrink-0 text-destructive" />
                <div className="space-y-1">
                  <p className="text-sm font-medium">
                    Failed to load categories
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {categoriesError}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => retryCategories()}
              >
                <RefreshCw className="size-3.5" />
                Retry
              </Button>
            </div>
          ) : categoriesLoading ? (
            <Skeleton className="h-64 w-full rounded-xl" />
          ) : filteredCategories.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-14 text-center">
              <p className="text-sm font-semibold">
                {categories.length === 0
                  ? "No categories yet"
                  : "No categories match your filter"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {categories.length === 0
                  ? "Create a category before adding books to the catalog."
                  : "Adjust or clear the search filter."}
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-border/80 bg-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Catalog Books</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCategories.map((category) => {
                    const count =
                      bookCountByCategory.get(
                        category.name.trim().toLowerCase()
                      ) ?? 0;

                    return (
                      <TableRow key={category.id}>
                        <TableCell className="font-medium">
                          {category.name}
                        </TableCell>
                        <TableCell className="max-w-md text-xs text-muted-foreground">
                          <span className="line-clamp-2">
                            {category.description?.trim()
                              ? category.description
                              : "—"}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">{count}</Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {formatLocalDate(category.createdAt)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Edit ${category.name}`}
                              onClick={() => {
                                setEditingCategory(category);
                                setCategoryDialogOpen(true);
                              }}
                            >
                              <Pencil className="size-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              className="text-destructive hover:text-destructive"
                              aria-label={`Delete ${category.name}`}
                              onClick={() => setDeletingCategory(category)}
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>

      <BookFormDialog
        open={bookDialogOpen}
        onOpenChange={(open) => {
          setBookDialogOpen(open);
          if (!open) setEditingBook(null);
        }}
        book={editingBook}
        categories={categories}
        onSaved={handleBookSaved}
      />

      <CategoryFormDialog
        open={categoryDialogOpen}
        onOpenChange={(open) => {
          setCategoryDialogOpen(open);
          if (!open) setEditingCategory(null);
        }}
        category={editingCategory}
        onSaved={handleCategorySaved}
      />

      <UploadEbookDialog
        key={uploadBook?.id ?? "none"}
        open={Boolean(uploadBook)}
        onOpenChange={(open) => {
          if (!open) setUploadBook(null);
        }}
        book={uploadBook}
        onUploaded={(updated) => {
          handleBookSaved(updated);
          setUploadBook(updated);
        }}
      />

      <AlertDialog
        open={Boolean(deletingBook)}
        onOpenChange={(open) => {
          if (!open && !isDeletingBook) setDeletingBook(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete book?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete{" "}
              <strong className="text-foreground">
                {deletingBook?.title}
              </strong>{" "}
              from the catalog. Deletion will be rejected if any copy is
              currently issued.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeletingBook}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isDeletingBook}
              onClick={(e) => {
                e.preventDefault();
                void confirmDeleteBook();
              }}
            >
              {isDeletingBook ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete Book"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={Boolean(deletingCategory)}
        onOpenChange={(open) => {
          if (!open && !isDeletingCategory) setDeletingCategory(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete category?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{" "}
              <strong className="text-foreground">
                {deletingCategory?.name}
              </strong>
              ? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeletingCategory}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isDeletingCategory}
              onClick={(e) => {
                e.preventDefault();
                void confirmDeleteCategory();
              }}
            >
              {isDeletingCategory ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete Category"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
