# Athenaeum — Library Management System Frontend

Next.js App Router + TypeScript frontend for the Spring Boot Library Management System API.

## Tech Stack

- **Framework:** Next.js 16 (App Router) & React 19
- **Language:** TypeScript (strict mode)
- **Styling & UI:** Tailwind CSS v4 + shadcn/ui (`radix-nova`) + Lucide icons + Sonner toasts
- **Forms & Validation:** `react-hook-form`, `zod`, `@hookform/resolvers`
- **Data Fetching:** Standard `fetch` API via typed service modules (`src/services`) and React contexts/hooks (`src/contexts`, `src/hooks`)

## Prerequisites

- **Node.js:** v20+ (verified on v24.22.3)
- **Package Manager:** `pnpm` (project uses `pnpm@12.25.1`)
- **Backend Service:** Running Spring Boot Library Management System backend implementing `/api/v1/*`

## Setup & Commands

1. Copy the environment example file:

   ```bash
   cp .env.example .env.local
   ```

2. Set `NEXT_PUBLIC_API_URL` in `.env.local` (defaults to `http://localhost:8080` if omitted; `/api/v1` is normalized automatically without duplication):

   ```env
   NEXT_PUBLIC_API_URL=http://localhost:8080
   ```

3. Install dependencies and start the development server:

   ```bash
   pnpm install
   pnpm dev
   ```

4. Production verification commands:

   ```bash
   pnpm lint
   pnpm exec tsc --noEmit
   pnpm build
   ```

## Backend Prerequisites & Notes

- **CORS Prerequisite:** No CORS configuration has been identified in the backend. Cross-origin browser calls from `http://localhost:3000` to `http://localhost:8080` (or another API origin) will be blocked by browser CORS policy unless the Spring Boot backend permits the frontend origin, headers (`Authorization`, `Content-Type`), and methods (`GET`, `POST`, `PATCH`, `DELETE`, `OPTIONS`), or both apps are served through a single same-origin reverse proxy.
- **S3 Presigned PUT Upload:** Admin ebook uploads stream PDF bytes directly to the returned `bookUrl` using `PUT` with `Content-Type: application/pdf` and **no** `Authorization` header. Target object storage CORS must permit `PUT` from the frontend origin.
- **Token Storage Tradeoff:** Because the backend returns the JWT directly in `/api/v1/auth/loginUser` and `/api/v1/auth/registerUser` responses without an `HttpOnly` cookie session or logout endpoint, the token is persisted client-side in `localStorage` and cleared locally on sign-out or confirmed API `401` responses. Decoded JWT `role` claims are used strictly for UI navigation/display; backend authorization remains authoritative.
- **Contract Scope:**
  - Book types are strictly `HARDCOVER` and `EBOOK` (`HARDCOVER` requires `totalCopies >= 1`; `EBOOK` allows `0` or more, and borrow availability respects `availableCopies > 0` for both types).
  - Search and category filtering run client-side against `GET /api/v1/getAllBooks` and `GET /api/v1/getAllCategories`.
  - Overdue badges in `/my-books` are derived client-side by comparing `dueDate` (parsed as local date-time) with the current clock; no monetary fine calculation or fine endpoint exists.

## Implemented Routes

- `/` — Public book catalog with search, category/type/availability filters, book details dialog, and borrow/read actions
- `/categories` — Public category directory with client-derived book counts and direct links to filtered catalog views
- `/login` & `/register` — Member sign-in and member registration (`USER` role only)
- `/my-books` — Authenticated member dashboard (`ISSUED` active borrows, overdue indicators, return confirmation, and `RETURNED` history)
- `/books/[id]/read` — Authenticated ebook reader requesting a 15-minute signed PDF URL from `GET /api/v1/books/{bookId}/read`
- `/admin` — `ADMIN`-guarded console for book CRUD, 3-step ebook PDF uploads, and category CRUD
