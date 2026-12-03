"use client";

import React, { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Loader2 } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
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
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { type BookFormValues, bookSchema } from "@/lib/validators";
import { booksService } from "@/services/books.service";
import { ApiClientError, parseFieldValidationError } from "@/types/api";
import type { BookResponseDTO, BookType } from "@/types/book";
import type { CategoriesResponseDTO } from "@/types/category";

interface BookFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  book: BookResponseDTO | null;
  categories: CategoriesResponseDTO[];
  onSaved: (book: BookResponseDTO) => void;
}

const BOOK_FORM_FIELDS = new Set<keyof BookFormValues>([
  "title",
  "author",
  "price",
  "length",
  "category",
  "type",
  "totalCopies",
]);

function resolveInitialType(rawType: string | null | undefined): BookType {
  const upper = rawType?.trim().toUpperCase();
  return upper === "EBOOK" ? "EBOOK" : "HARDCOVER";
}

export function BookFormDialog({
  open,
  onOpenChange,
  book,
  categories,
  onSaved,
}: BookFormDialogProps) {
  const isEditing = Boolean(book);
  const [formError, setFormError] = useState<string | null>(null);

  const activeCategoryNames = new Set(categories.map((cat) => cat.name));
  const initialCategory =
    book?.category && activeCategoryNames.has(book.category)
      ? book.category
      : categories[0]?.name ?? "";

  const form = useForm<BookFormValues>({
    resolver: zodResolver(bookSchema),
    defaultValues: {
      title: book?.title ?? "",
      author: book?.author ?? "",
      price: book?.price ?? 1,
      length: book?.length ?? 1,
      category: initialCategory,
      type: resolveInitialType(book?.type),
      totalCopies: book?.totalCopies ?? 1,
    },
  });

  useEffect(() => {
    if (!open) return;
    const validCat =
      book?.category && categories.some((cat) => cat.name === book.category)
        ? book.category
        : categories[0]?.name ?? "";

    form.reset({
      title: book?.title ?? "",
      author: book?.author ?? "",
      price: book?.price ?? 1,
      length: book?.length ?? 1,
      category: validCat,
      type: resolveInitialType(book?.type),
      totalCopies: book?.totalCopies ?? 1,
    });
  }, [open, book, categories, form]);

  function handleDialogOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setFormError(null);
    }
    onOpenChange(nextOpen);
  }

  const selectedType = useWatch({
    control: form.control,
    name: "type",
  });
  const currentlyIssued =
    book &&
    book.totalCopies !== null &&
    book.availableCopies !== null
      ? Math.max(0, book.totalCopies - book.availableCopies)
      : 0;

  async function onSubmit(values: BookFormValues) {
    setFormError(null);
    const payload = {
      title: values.title.trim(),
      author: values.author.trim(),
      price: values.price,
      length: values.length,
      category: values.category.trim(),
      type: values.type,
      totalCopies: values.totalCopies,
    };

    try {
      const saved = isEditing && book
        ? await booksService.updateBook(book.id, payload)
        : await booksService.addBook(payload);
      toast.success(
        isEditing
          ? `Updated "${saved.title}".`
          : `Added "${saved.title}" to catalog.`
      );
      onSaved(saved);
      onOpenChange(false);
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : "Unable to save book. Please check the form and try again.";
      const fieldError = parseFieldValidationError(message);
      if (
        fieldError &&
        BOOK_FORM_FIELDS.has(fieldError.field as keyof BookFormValues)
      ) {
        form.setError(fieldError.field as keyof BookFormValues, {
          message: fieldError.message,
        });
      }
      setFormError(message);
      toast.error(message);
    }
  }

  const noCategoriesAvailable = categories.length === 0;

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Book" : "Add New Book"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Updating a book sends the full book details. Currently issued copy counts are preserved by the server."
              : "Create a physical HARDCOVER or digital EBOOK record in an active category."}
          </DialogDescription>
        </DialogHeader>

        {noCategoriesAvailable ? (
          <div className="rounded-lg border border-amber-300/70 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
            No active categories exist yet. Create at least one category in the
            Categories tab before adding or updating a book.
          </div>
        ) : null}

        {isEditing &&
        book?.category &&
        !activeCategoryNames.has(book.category) ? (
          <div className="rounded-lg border border-amber-300/70 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
            This book&apos;s previous category (&ldquo;{book.category}&rdquo;)
            is not in the active category list. Select an active category below
            before saving.
          </div>
        ) : null}

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {formError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{formError}</span>
              </div>
            ) : null}

            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Designing Data-Intensive Applications"
                      disabled={form.formState.isSubmitting}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="author"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Author</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Martin Kleppmann"
                      disabled={form.formState.isSubmitting}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={
                        form.formState.isSubmitting || noCategoriesAvailable
                      }
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {categories.map((cat) => (
                          <SelectItem key={cat.id} value={cat.name}>
                            {cat.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Book Type</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={form.formState.isSubmitting}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select format" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="HARDCOVER">
                          HARDCOVER (Physical)
                        </SelectItem>
                        <SelectItem value="EBOOK">EBOOK (Digital)</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <FormField
                control={form.control}
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Price (int)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={1}
                        step={1}
                        disabled={form.formState.isSubmitting}
                        value={Number.isNaN(field.value) ? "" : field.value}
                        onChange={(e) => {
                          const raw = e.target.value;
                          field.onChange(raw === "" ? Number.NaN : Number(raw));
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="length"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Length (pages)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={1}
                        step={1}
                        disabled={form.formState.isSubmitting}
                        value={Number.isNaN(field.value) ? "" : field.value}
                        onChange={(e) => {
                          const raw = e.target.value;
                          field.onChange(raw === "" ? Number.NaN : Number(raw));
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="totalCopies"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Total Copies</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={selectedType === "HARDCOVER" ? 1 : 0}
                        step={1}
                        disabled={form.formState.isSubmitting}
                        value={Number.isNaN(field.value) ? "" : field.value}
                        onChange={(e) => {
                          const raw = e.target.value;
                          field.onChange(raw === "" ? Number.NaN : Number(raw));
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormDescription>
              {selectedType === "HARDCOVER"
                ? "HARDCOVER requires at least 1 copy."
                : "EBOOK permits 0 or more copies (copies are still required for borrowing)."}
              {isEditing && currentlyIssued > 0
                ? ` Currently issued: ${currentlyIssued} (total cannot be below ${currentlyIssued}).`
                : ""}
            </FormDescription>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={form.formState.isSubmitting}
                onClick={() => handleDialogOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={form.formState.isSubmitting || noCategoriesAvailable}
              >
                {form.formState.isSubmitting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Saving...
                  </>
                ) : isEditing ? (
                  "Save Changes"
                ) : (
                  "Create Book"
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
