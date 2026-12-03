import type { Metadata } from "next";
import { Suspense } from "react";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { Providers } from "@/components/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Athenaeum | Library Management System",
    template: "%s | Athenaeum Library",
  },
  description:
    "Browse physical hardcover and digital ebook titles, manage personal borrowings, and administer library collections.",
};

function NavbarFallback() {
  return (
    <header className="sticky top-0 z-40 h-16 border-b border-border/80 bg-background/95" />
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground">
        <Providers>
          <Suspense fallback={<NavbarFallback />}>
            <Navbar />
          </Suspense>
          <main className="flex-1">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
