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
import { Textarea } from "@/components/ui/textarea";
import { type CategoryFormValues, categorySchema } from "@/lib/validators";
import { categoriesService } from "@/services/categories.service";
import { ApiClientError, parseFieldValidationError } from "@/types/api";
import type { CategoriesResponseDTO } from "@/types/category";

interface CategoryFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: CategoriesResponseDTO | null;
  onSaved: (category: CategoriesResponseDTO) => void;
}

export function CategoryFormDialog({
  open,
  onOpenChange,
  category,
  onSaved,
}: CategoryFormDialogProps) {
  const isEditing = Boolean(category);
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: category?.name ?? "",
      description: category?.description ?? "",
    },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({
      name: category?.name ?? "",
      description: category?.description ?? "",
    });
  }, [open, category, form]);

  function handleDialogOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setFormError(null);
    }
    onOpenChange(nextOpen);
  }

  const watchedDescription = useWatch({
    control: form.control,
    name: "description",
  });
  const descriptionLength = (watchedDescription ?? "").length;

  async function onSubmit(values: CategoryFormValues) {
    setFormError(null);
    const trimmedDesc = values.description?.trim() ?? "";
    const payload = {
      name: values.name.trim(),
      description: trimmedDesc.length > 0 ? trimmedDesc : null,
    };

    try {
      const saved =
        isEditing && category
          ? await categoriesService.updateCategory(category.id, payload)
          : await categoriesService.addCategory(payload);

      toast.success(
        isEditing
          ? `Updated category "${saved.name}".`
          : `Created category "${saved.name}".`
      );
      onSaved(saved);
      onOpenChange(false);
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : "Unable to save category. Please check your input and try again.";
      const fieldError = parseFieldValidationError(message);
      if (
        fieldError &&
        (fieldError.field === "name" || fieldError.field === "description")
      ) {
        form.setError(fieldError.field, { message: fieldError.message });
      }
      setFormError(message);
      toast.error(message);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Category" : "Add New Category"}
          </DialogTitle>
          <DialogDescription>
            Categories organize books in the catalog. Names must be between 2
            and 50 characters.
          </DialogDescription>
        </DialogHeader>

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
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category Name</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Distributed Systems"
                      maxLength={50}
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
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description (optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={4}
                      maxLength={1000}
                      placeholder="Books covering consensus, fault tolerance, and scalable backend architecture."
                      disabled={form.formState.isSubmitting}
                      {...field}
                    />
                  </FormControl>
                  <FormDescription className="flex justify-between">
                    <span>Optional summary shown on the Categories page.</span>
                    <span>{descriptionLength} / 1000</span>
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={form.formState.isSubmitting}
                onClick={() => handleDialogOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Saving...
                  </>
                ) : isEditing ? (
                  "Save Category"
                ) : (
                  "Create Category"
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
