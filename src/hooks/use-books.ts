"use client";

import { useCallback, useEffect, useState } from "react";
import { booksService } from "@/services/books.service";
import { ApiClientError } from "@/types/api";
import type { BookResponseDTO } from "@/types/book";

export function useBooks() {
  const [books, setBooks] = useState<BookResponseDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchBooks = useCallback(async (options?: { silent?: boolean }) => {
    if (options?.silent) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      const data = await booksService.getAllBooks();
      setBooks(data);
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : "Unable to load books from the catalog.";
      setError(message);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    booksService
      .getAllBooks(controller.signal)
      .then((data) => {
        setBooks(data);
        setError(null);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        const message =
          err instanceof ApiClientError
            ? err.message
            : "Unable to load books from the catalog.";
        setError(message);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, []);

  return {
    books,
    setBooks,
    isLoading,
    isRefreshing,
    error,
    refresh: () => fetchBooks({ silent: true }),
    retry: () => fetchBooks({ silent: false }),
  };
}
