export type BorrowStatus = "ISSUED" | "RETURNED";

export interface BorrowResponseDTO {
  bookId: string;
  borrowId: string;
  bookTitle: string;
  status: BorrowStatus;
  /** Exact backend field spelling (`availableCopes`). */
  availableCopes: number | null;
  issueAt: string;
  dueDate: string;
  returnAt: string | null;
}
