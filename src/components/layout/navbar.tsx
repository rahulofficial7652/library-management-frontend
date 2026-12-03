"use client";

import React, { useLayoutEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookMarked,
  BookOpen,
  ChevronDown,
  FolderTree,
  Library,
  LogOut,
  Menu,
  ShieldCheck,
  User as UserIcon,
  X,
} from "lucide-react";
import { cn } from "cn";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MAX_ACTIVE_BORROWS } from "@/contexts/borrow-context";
import { useAuth } from "@/hooks/use-auth";
import { useMyBooks } from "@/hooks/use-my-books";

export function Navbar() {
  const pathname = usePathname();
  const { user, isInitialized, isAuthenticated, isAdmin, logout } = useAuth();
  const { activeCount } = useMyBooks();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Close transient mobile navigation state if Activity hides this tree.
  useLayoutEffect(() => {
    return () => {
      setMobileMenuOpen(false);
    };
  }, []);

  const navLinks = [
    { href: "/", label: "Catalog", icon: Library, show: true },
    { href: "/categories", label: "Categories", icon: FolderTree, show: true },
    {
      href: "/my-books",
      label: "My Books",
      icon: BookMarked,
      show: isInitialized && isAuthenticated,
      badge: `${activeCount}/${MAX_ACTIVE_BORROWS}`,
    },
    {
      href: "/admin",
      label: "Admin Console",
      icon: ShieldCheck,
      show: isInitialized && isAdmin,
    },
  ].filter((item) => item.show);

  const displayName = user?.userName || user?.email || "Member";

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-foreground transition-opacity hover:opacity-85"
          >
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
              <BookOpen className="size-4.5" />
            </span>
            <div className="flex flex-col leading-none">
              <span className="text-sm font-semibold tracking-tight">
                Athenaeum
              </span>
              <span className="text-[11px] text-muted-foreground">
                Library Portal
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  )}
                >
                  <Icon className="size-4" />
                  <span>{item.label}</span>
                  {item.badge ? (
                    <Badge
                      variant="secondary"
                      className="ml-0.5 h-4.5 px-1.5 text-[11px]"
                    >
                      {item.badge}
                    </Badge>
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {!isInitialized ? (
            <div className="h-8 w-28 animate-pulse rounded-lg bg-muted" />
          ) : isAuthenticated ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="hidden h-9 gap-2 px-3 md:inline-flex"
                >
                  <UserIcon className="size-3.5 text-muted-foreground" />
                  <span className="max-w-44 truncate text-xs font-medium">
                    {displayName}
                  </span>
                  {user?.role ? (
                    <Badge
                      variant={isAdmin ? "default" : "secondary"}
                      className="h-4.5 px-1.5 text-[10px] uppercase"
                    >
                      {user.role}
                    </Badge>
                  ) : null}
                  <ChevronDown className="size-3.5 text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    {user?.userName ? (
                      <p className="text-sm font-medium leading-none">
                        {user.userName}
                      </p>
                    ) : null}
                    <p className="truncate text-xs text-muted-foreground">
                      {user?.email}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/my-books" className="cursor-pointer">
                    <BookMarked className="size-4" />
                    <span>My Books ({activeCount}/{MAX_ACTIVE_BORROWS})</span>
                  </Link>
                </DropdownMenuItem>
                {isAdmin ? (
                  <DropdownMenuItem asChild>
                    <Link href="/admin" className="cursor-pointer">
                      <ShieldCheck className="size-4" />
                      <span>Admin Console</span>
                    </Link>
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => logout({ redirectTo: "/" })}
                  className="cursor-pointer"
                >
                  <LogOut className="size-4" />
                  <span>Sign Out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <Button variant="ghost" size="sm" asChild>
                <Link href="/login">Sign In</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/register">Create Account</Link>
              </Button>
            </div>
          )}

          <Button
            variant="outline"
            size="icon"
            className="md:hidden"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? (
              <X className="size-4" />
            ) : (
              <Menu className="size-4" />
            )}
          </Button>
        </div>
      </div>

      {mobileMenuOpen ? (
        <div className="border-t border-border/80 bg-background px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  )}
                >
                  <span className="flex items-center gap-2">
                    <Icon className="size-4" />
                    {item.label}
                  </span>
                  {item.badge ? (
                    <Badge variant="secondary" className="text-[11px]">
                      {item.badge}
                    </Badge>
                  ) : null}
                </Link>
              );
            })}
          </nav>

          <div className="mt-3 border-t border-border/80 pt-3">
            {!isInitialized ? null : isAuthenticated ? (
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{displayName}</p>
                  <p className="text-xs text-muted-foreground">
                    Role: {user?.role ?? "USER"}
                  </p>
                </div>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    logout({ redirectTo: "/" });
                  }}
                >
                  <LogOut className="size-3.5" />
                  Sign Out
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  asChild
                >
                  <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                    Sign In
                  </Link>
                </Button>
                <Button size="sm" className="flex-1" asChild>
                  <Link
                    href="/register"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Create Account
                  </Link>
                </Button>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
