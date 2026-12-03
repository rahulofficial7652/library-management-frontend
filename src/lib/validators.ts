import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .pipe(z.email("Enter the valid email")),
  password: z
    .string()
    .min(1, "Password must required")
    .min(6, "Password must be at least 6 characters"),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  userName: z.string().trim().min(1, "User Name is required"),
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .pipe(z.email("Enter the valid email")),
  password: z
    .string()
    .min(1, "Password must required")
    .min(6, "Password must be at least 6 characters"),
});

export type RegisterFormValues = z.infer<typeof registerSchema>;

export const bookSchema = z
  .object({
    title: z.string().trim().min(1, "Book name is required"),
    author: z.string().trim().min(1, "Author name is required"),
    price: z
      .number({ message: "Price is required" })
      .int("Price must be a whole number")
      .positive("Price must be greater than 0"),
    length: z
      .number({ message: "Book length required" })
      .int("Book length must be a whole number")
      .positive("Book length must be greater than 0"),
    category: z.string().trim().min(1, "Category is required"),
    type: z.enum(["HARDCOVER", "EBOOK"], {
      message: "Type is required",
    }),
    totalCopies: z
      .number({ message: "Total copies is required" })
      .int("Total copies must be a whole number")
      .min(0, "Total copies cannot be negative"),
  })
  .superRefine((values, ctx) => {
    if (values.type === "HARDCOVER" && values.totalCopies < 1) {
      ctx.addIssue({
        code: "custom",
        path: ["totalCopies"],
        message: "At least 1 copy is required for HARDCOVER books",
      });
    }
  });

export type BookFormValues = z.infer<typeof bookSchema>;

export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Book Categories are required")
    .min(2, "Category name must be between 2 and 50 characters")
    .max(50, "Category name must be between 2 and 50 characters"),
  description: z
    .string()
    .max(1000, "Description must not exceed 1000 characters")
    .optional(),
});

export type CategoryFormValues = z.infer<typeof categorySchema>;

export function validatePdfFile(file: File | null | undefined): string | null {
  if (!file) {
    return "Please select a PDF file to upload.";
  }

  const hasPdfExtension = file.name.trim().toLowerCase().endsWith(".pdf");
  const hasPdfMime = file.type === "application/pdf";

  if (!hasPdfExtension || !hasPdfMime) {
    return "Only valid PDF files (.pdf with MIME type application/pdf) are allowed.";
  }

  if (file.size <= 0) {
    return "The selected PDF file appears to be empty.";
  }

  return null;
}
