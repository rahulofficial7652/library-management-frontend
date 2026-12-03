import type { Metadata } from "next";
import { AuthGuard } from "@/components/auth/auth-guard";
import { MyBooksView } from "@/components/borrow/my-books-view";

export const metadata: Metadata = {
  title: "My Books",
};

export default function MyBooksPage() {
  return (
    <AuthGuard>
      <MyBooksView />
    </AuthGuard>
  );
}
