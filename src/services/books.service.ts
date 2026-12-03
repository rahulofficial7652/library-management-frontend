import {
  apiFetch,
  uploadFileToPresignedUrl,
} from "@/services/api-client";
import type {
  BookPresignedUrlResponseDTO,
  BookRequestDTO,
  BookResponseDTO,
  BookUploadUrlRequestDTO,
} from "@/types/book";

export const booksService = {
  getAllBooks(signal?: AbortSignal): Promise<BookResponseDTO[]> {
    return apiFetch<BookResponseDTO[]>("/api/v1/getAllBooks", {
      method: "GET",
      skipAuth: true,
      signal,
    });
  },

  addBook(payload: BookRequestDTO): Promise<BookResponseDTO> {
    return apiFetch<BookResponseDTO>("/api/v1/addBook", {
      method: "POST",
      body: payload,
    });
  },

  updateBook(bookId: string, payload: BookRequestDTO): Promise<BookResponseDTO> {
    return apiFetch<BookResponseDTO>(`/api/v1/updateBook/${bookId}`, {
      method: "PATCH",
      body: payload,
    });
  },

  deleteBook(bookId: string): Promise<string> {
    return apiFetch<string>(`/api/v1/deleteBook/${bookId}`, {
      method: "DELETE",
    });
  },

  getUploadUrl(
    bookId: string,
    payload: BookUploadUrlRequestDTO
  ): Promise<BookPresignedUrlResponseDTO> {
    return apiFetch<BookPresignedUrlResponseDTO>(
      `/api/v1/books/${bookId}/uploadUrl`,
      {
        method: "POST",
        body: payload,
      }
    );
  },

  uploadPdfToS3(
    presignedUrl: string,
    file: File,
    signal?: AbortSignal
  ): Promise<void> {
    return uploadFileToPresignedUrl(presignedUrl, file, signal);
  },

  confirmUpload(bookId: string, s3Key: string): Promise<BookResponseDTO> {
    return apiFetch<BookResponseDTO>(
      `/api/v1/books/${bookId}/confirmUpload?s3Key=${encodeURIComponent(s3Key)}`,
      {
        method: "PATCH",
      }
    );
  },

  readBook(
    bookId: string,
    signal?: AbortSignal
  ): Promise<BookPresignedUrlResponseDTO> {
    return apiFetch<BookPresignedUrlResponseDTO>(
      `/api/v1/books/${bookId}/read`,
      {
        method: "GET",
        signal,
      }
    );
  },
};
