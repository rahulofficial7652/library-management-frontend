"use client";

import { useCallback, useEffect, useState } from "react";
import { categoriesService } from "@/services/categories.service";
import { ApiClientError } from "@/types/api";
import type { CategoriesResponseDTO } from "@/types/category";

export function useCategories() {
  const [categories, setCategories] = useState<CategoriesResponseDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchCategories = useCallback(async (options?: { silent?: boolean }) => {
    if (options?.silent) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      const data = await categoriesService.getAllCategories();
      setCategories(data);
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : "Unable to load book categories.";
      setError(message);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    categoriesService
      .getAllCategories(controller.signal)
      .then((data) => {
        setCategories(data);
        setError(null);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        const message =
          err instanceof ApiClientError
            ? err.message
            : "Unable to load book categories.";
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
    categories,
    setCategories,
    isLoading,
    isRefreshing,
    error,
    refresh: () => fetchCategories({ silent: true }),
    retry: () => fetchCategories({ silent: false }),
  };
}
