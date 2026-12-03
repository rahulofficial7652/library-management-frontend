export type BookType = "HARDCOVER" | "EBOOK";

export interface BookResponseDTO {
  id: string;
  title: string;
  author: string;
  price: number;
  length: number;
  category: string | null;
  type: BookType | string | null;
  hasPdf: boolean;
  totalCopies: number | null;
  availableCopies: number | null;
  createdAt: string;
}

export interface BookRequestDTO {
  title: string;
  author: string;
  price: number;
  length: number;
  category: string;
  type: BookType;
  totalCopies: number;
}

export interface BookUploadUrlRequestDTO {
  fileName: string;
  contentType: string;
}

export interface BookPresignedUrlResponseDTO {
  bookUrl: string;
  s3Key: string;
  expiresInMinute: number;
}
