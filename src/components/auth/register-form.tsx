"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, BookOpen, Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import { sanitizeReturnTo } from "@/lib/navigation";
import { type RegisterFormValues, registerSchema } from "@/lib/validators";
import { ApiClientError, parseFieldValidationError } from "@/types/api";

export function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { register, isInitialized, isAuthenticated } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);

  const returnTo = sanitizeReturnTo(searchParams.get("returnTo"));

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      userName: "",
      email: "",
      password: "",
    },
  });

  useEffect(() => {
    if (isInitialized && isAuthenticated) {
      router.replace(returnTo);
    }
  }, [isInitialized, isAuthenticated, returnTo, router]);

  async function onSubmit(values: RegisterFormValues) {
    setFormError(null);
    try {
      await register({
        userName: values.userName.trim(),
        email: values.email.trim(),
        password: values.password,
      });
      toast.success("Account created. Welcome to Athenaeum.");
      router.replace(returnTo);
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : "Unable to complete registration. Please try again.";
      const fieldError = parseFieldValidationError(message);
      if (
        fieldError &&
        (fieldError.field === "userName" ||
          fieldError.field === "email" ||
          fieldError.field === "password")
      ) {
        form.setError(fieldError.field, { message: fieldError.message });
      }
      setFormError(message);
      toast.error(message);
    }
  }

  return (
    <Card className="w-full max-w-md shadow-xs">
      <CardHeader className="space-y-1.5">
        <div className="mb-1 flex items-center gap-2 text-muted-foreground">
          <BookOpen className="size-4" />
          <span className="text-xs font-medium uppercase tracking-wider">
            Library Membership
          </span>
        </div>
        <CardTitle className="text-xl">Create your account</CardTitle>
        <CardDescription>
          Register as a library member to borrow books and read digital ebooks.
        </CardDescription>
      </CardHeader>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <CardContent className="space-y-4">
            {formError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{formError}</span>
              </div>
            ) : null}

            <FormField
              control={form.control}
              name="userName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>User Name</FormLabel>
                  <FormControl>
                    <Input
                      type="text"
                      autoComplete="name"
                      placeholder="Alex Reader"
                      disabled={form.formState.isSubmitting}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      autoComplete="email"
                      placeholder="reader@example.com"
                      disabled={form.formState.isSubmitting}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Password</FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      autoComplete="new-password"
                      placeholder="Minimum 6 characters"
                      disabled={form.formState.isSubmitting}
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Must be at least 6 characters. Self-registration creates a
                    standard member account.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>

          <CardFooter className="mt-4 flex flex-col gap-3">
            <Button
              type="submit"
              className="w-full"
              disabled={form.formState.isSubmitting}
            >
              {form.formState.isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Creating account...
                </>
              ) : (
                "Create Account"
              )}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              Already have an account?{" "}
              <Link
                href={
                  returnTo !== "/"
                    ? `/login?returnTo=${encodeURIComponent(returnTo)}`
                    : "/login"
                }
                className="font-medium text-foreground underline underline-offset-4 hover:opacity-80"
              >
                Sign in
              </Link>
            </p>
          </CardFooter>
        </form>
      </Form>
    </Card>
  );
}
