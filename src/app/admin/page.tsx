import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminDashboardView } from "@/components/admin/admin-dashboard-view";
import { AuthGuard } from "@/components/auth/auth-guard";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Admin Console",
};

function AdminFallback() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Skeleton className="h-10 w-72" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-28 rounded-xl" />
      </div>
      <Skeleton className="h-72 w-full rounded-xl" />
    </div>
  );
}

export default function AdminPage() {
  return (
    <AuthGuard requireAdmin>
      <Suspense fallback={<AdminFallback />}>
        <AdminDashboardView />
      </Suspense>
    </AuthGuard>
  );
}
