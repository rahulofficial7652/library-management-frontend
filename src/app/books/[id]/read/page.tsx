import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthGuard } from "@/components/auth/auth-guard";
import { EbookReaderView } from "@/components/ebook/ebook-reader-view";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Read Ebook",
};

function ReaderFallback() {
  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-8 sm:px-6 lg:px-8">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-[70vh] w-full rounded-xl" />
    </div>
  );
}

async function ReaderGate({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <AuthGuard>
      <EbookReaderView key={id} bookId={id} />
    </AuthGuard>
  );
}

export default function ReadBookPage({
  params,
}: PageProps<"/books/[id]/read">) {
  return (
    <Suspense fallback={<ReaderFallback />}>
      <ReaderGate params={params} />
    </Suspense>
  );
}
