"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  FolderTree,
  RefreshCw,
  Search,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { useBooks } from "@/hooks/use-books";
import { useCategories } from "@/hooks/use-categories";
import { formatLocalDate } from "@/lib/date";

export function CategoriesView() {
  const { isAdmin } = useAuth();
  const {
    categories,
    isLoading,
    isRefreshing,
    error,
    refresh,
    retry,
  } = useCategories();
  const { books } = useBooks();
  const [search, setSearch] = useState("");

  const bookCountByCategory = useMemo(() => {
    const counts = new Map<string, number>();
    for (const book of books) {
      if (book.category) {
        const key = book.category.trim().toLowerCase();
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
    return counts;
  }, [books]);

  const filteredCategories = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return categories;
    return categories.filter(
      (cat) =>
        cat.name.toLowerCase().includes(query) ||
        (cat.description ?? "").toLowerCase().includes(query)
    );
  }, [categories, search]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <section className="flex flex-col justify-between gap-4 border-b border-border/80 pb-6 md:flex-row md:items-end">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            <FolderTree className="size-3.5" />
            <span>Collections</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Library Categories
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Browse all active library subjects. Select any category to filter
            the catalog directly. Book counts are derived from loaded catalog
            records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin ? (
            <Button size="sm" asChild>
              <Link href="/admin?tab=categories">
                <ShieldCheck className="size-4" />
                Manage Categories
              </Link>
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isRefreshing || isLoading}
            onClick={() => refresh()}
          >
            <RefreshCw
              className={`size-3.5 ${isRefreshing ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        </div>
      </section>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter categories by name or description..."
          className="pl-8"
        />
      </div>

      {error ? (
        <div
          role="alert"
          className="flex flex-col items-start justify-between gap-4 rounded-xl border border-destructive/30 bg-destructive/5 p-6 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 size-5 shrink-0 text-destructive" />
            <div className="space-y-1">
              <p className="text-sm font-medium">Could not load categories</p>
              <p className="text-xs text-muted-foreground">{error}</p>
            </div>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => retry()}>
            <RefreshCw className="size-3.5" />
            Try Again
          </Button>
        </div>
      ) : isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-44 rounded-xl" />
          ))}
        </div>
      ) : categories.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-16 text-center">
          <FolderTree className="mb-3 size-8 text-muted-foreground" />
          <h2 className="text-base font-semibold">No categories available</h2>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            No library categories have been created yet.
          </p>
        </div>
      ) : filteredCategories.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-16 text-center">
          <Search className="mb-3 size-8 text-muted-foreground" />
          <h2 className="text-base font-semibold">No matching categories</h2>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Try clearing your filter term.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => setSearch("")}
          >
            Clear filter
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCategories.map((category) => {
            const count =
              bookCountByCategory.get(category.name.trim().toLowerCase()) ?? 0;

            return (
              <Card
                key={category.id}
                className="flex h-full flex-col justify-between transition-colors hover:border-foreground/25"
              >
                <CardHeader className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base">{category.name}</CardTitle>
                    <Badge variant="secondary">
                      {count} {count === 1 ? "book" : "books"}
                    </Badge>
                  </div>
                  <CardDescription className="line-clamp-3 text-xs leading-relaxed">
                    {category.description?.trim()
                      ? category.description
                      : "No description provided."}
                  </CardDescription>
                </CardHeader>

                <CardContent className="text-xs text-muted-foreground">
                  Created {formatLocalDate(category.createdAt)}
                </CardContent>

                <CardFooter className="border-t border-border/60 pt-4">
                  <Button variant="outline" size="sm" className="w-full" asChild>
                    <Link
                      href={`/?category=${encodeURIComponent(category.name)}`}
                    >
                      <span>Browse {category.name}</span>
                      <ArrowRight className="size-3.5" />
                    </Link>
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
