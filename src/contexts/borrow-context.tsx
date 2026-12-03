"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { borrowService } from "@/services/borrow.service";
import { ApiClientError } from "@/types/api";
import type { BorrowResponseDTO } from "@/types/borrow";

export const MAX_ACTIVE_BORROWS = 5;

interface BorrowFetchState {
  forToken: string | null;
  borrows: BorrowResponseDTO[];
  error: string | null;
}

interface BorrowContextValue {
  borrows: BorrowResponseDTO[];
  activeBorrows: BorrowResponseDTO[];
  returnedBorrows: BorrowResponseDTO[];
  activeBookIds: Set<string>;
  activeCount: number;
  isLoading: boolean;
  error: string | null;
  borrowingBookId: string | null;
  returningBorrowId: string | null;
  refresh: (options?: { silent?: boolean }) => Promise<void>;
  borrowBook: (bookId: string) => Promise<BorrowResponseDTO | null>;
  returnBook: (borrowId: string) => Promise<BorrowResponseDTO | null>;
}

const BorrowContext = createContext<BorrowContextValue | null>(null);

export function BorrowProvider({ children }: { children: React.ReactNode }) {
  const { isInitialized, isAuthenticated, token } = useAuth();
  const [fetchState, setFetchState] = useState<BorrowFetchState>({
    forToken: null,
    borrows: [],
    error: null,
  });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [borrowingBookId, setBorrowingBookId] = useState<string | null>(null);
  const [returningBorrowId, setReturningBorrowId] = useState<string | null>(
    null
  );

  const refresh = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!isAuthenticated || !token) {
        return;
      }

      if (!options?.silent) {
        setIsRefreshing(true);
      }

      try {
        const data = await borrowService.getMyBooks();
        setFetchState({ forToken: token, borrows: data, error: null });
      } catch (err) {
        const message =
          err instanceof ApiClientError
            ? err.message
            : "Failed to load your borrowed books.";
        setFetchState((prev) => ({
          forToken: token,
          borrows: prev.forToken === token ? prev.borrows : [],
          error: message,
        }));
      } finally {
        setIsRefreshing(false);
      }
    },
    [isAuthenticated, token]
  );

  useEffect(() => {
    if (!isInitialized || !isAuthenticated || !token) {
      return;
    }

    const controller = new AbortController();

    borrowService
      .getMyBooks(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setFetchState({ forToken: token, borrows: data, error: null });
        }
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        const message =
          err instanceof ApiClientError
            ? err.message
            : "Failed to load your borrowed books.";
        if (!controller.signal.aborted) {
          setFetchState({ forToken: token, borrows: [], error: message });
        }
      });

    return () => {
      controller.abort();
    };
  }, [isInitialized, isAuthenticated, token]);

  const borrowBook = useCallback(
    async (bookId: string): Promise<BorrowResponseDTO | null> => {
      if (borrowingBookId) return null;
      setBorrowingBookId(bookId);
      try {
        const result = await borrowService.borrowBook(bookId);
        toast.success(`Borrowed "${result.bookTitle}".`);
        await refresh({ silent: true });
        return result;
      } catch (err) {
        const message =
          err instanceof ApiClientError
            ? err.message
            : "Unable to borrow this book.";
        toast.error(message);
        return null;
      } finally {
        setBorrowingBookId(null);
      }
    },
    [borrowingBookId, refresh]
  );

  const returnBook = useCallback(
    async (borrowId: string): Promise<BorrowResponseDTO | null> => {
      if (returningBorrowId) return null;
      setReturningBorrowId(borrowId);
      try {
        const result = await borrowService.returnBook(borrowId);
        toast.success(`Returned "${result.bookTitle}".`);
        await refresh({ silent: true });
        return result;
      } catch (err) {
        const message =
          err instanceof ApiClientError
            ? err.message
            : "Unable to return this book.";
        toast.error(message);
        return null;
      } finally {
        setReturningBorrowId(null);
      }
    },
    [returningBorrowId, refresh]
  );

  const activeSessionMatch = Boolean(
    isInitialized && isAuthenticated && token && fetchState.forToken === token
  );

  const borrows = useMemo(
    () => (activeSessionMatch ? fetchState.borrows : []),
    [activeSessionMatch, fetchState.borrows]
  );

  const error = activeSessionMatch ? fetchState.error : null;

  const isLoading = Boolean(
    isInitialized &&
      isAuthenticated &&
      token &&
      (fetchState.forToken !== token || isRefreshing)
  );

  const activeBorrows = useMemo(
    () => borrows.filter((record) => record.status === "ISSUED"),
    [borrows]
  );

  const returnedBorrows = useMemo(
    () => borrows.filter((record) => record.status === "RETURNED"),
    [borrows]
  );

  const activeBookIds = useMemo(
    () => new Set(activeBorrows.map((record) => record.bookId)),
    [activeBorrows]
  );

  const value = useMemo<BorrowContextValue>(
    () => ({
      borrows,
      activeBorrows,
      returnedBorrows,
      activeBookIds,
      activeCount: activeBorrows.length,
      isLoading,
      error,
      borrowingBookId,
      returningBorrowId,
      refresh,
      borrowBook,
      returnBook,
    }),
    [
      borrows,
      activeBorrows,
      returnedBorrows,
      activeBookIds,
      isLoading,
      error,
      borrowingBookId,
      returningBorrowId,
      refresh,
      borrowBook,
      returnBook,
    ]
  );

  return (
    <BorrowContext.Provider value={value}>{children}</BorrowContext.Provider>
  );
}

export function useBorrowContext(): BorrowContextValue {
  const ctx = useContext(BorrowContext);
  if (!ctx) {
    throw new Error("useMyBooks must be used within a BorrowProvider.");
  }
  return ctx;
}
