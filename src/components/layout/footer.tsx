import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-border/70 bg-muted/20">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-2 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <p>Athenaeum Library Management System · Reader &amp; Catalog Client</p>
        <div className="flex items-center gap-4">
          <Link href="/" className="hover:text-foreground">
            Catalog
          </Link>
          <Link href="/categories" className="hover:text-foreground">
            Categories
          </Link>
          <Link href="/my-books" className="hover:text-foreground">
            My Books
          </Link>
        </div>
      </div>
    </footer>
  );
}
