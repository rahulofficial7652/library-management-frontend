"use client";

import React from "react";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/contexts/auth-context";
import { BorrowProvider } from "@/contexts/borrow-context";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem
      disableTransitionOnChange
    >
      <AuthProvider>
        <BorrowProvider>
          {children}
          <Toaster richColors position="top-right" closeButton />
        </BorrowProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
