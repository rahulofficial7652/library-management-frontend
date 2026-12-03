"use client";

import { useBorrowContext } from "@/contexts/borrow-context";

export function useMyBooks() {
  return useBorrowContext();
}
