import { apiFetch } from "@/services/api-client";
import type { BorrowResponseDTO } from "@/types/borrow";

export const borrowService = {
  borrowBook(bookId: string): Promise<BorrowResponseDTO> {
    return apiFetch<BorrowResponseDTO>(`/api/v1/borrowBook/${bookId}`, {
      method: "POST",
    });
  },

  returnBook(borrowId: string): Promise<BorrowResponseDTO> {
    return apiFetch<BorrowResponseDTO>(`/api/v1/returnBook/${borrowId}`, {
      method: "POST",
    });
  },

  getMyBooks(signal?: AbortSignal): Promise<BorrowResponseDTO[]> {
    return apiFetch<BorrowResponseDTO[]>("/api/v1/myBooks", {
      method: "GET",
      signal,
    });
  },
};
