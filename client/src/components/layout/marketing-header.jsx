"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

function BrandLockup({ href = "/" }) {
  return (
    <Link href={href} className="flex items-center gap-2.5">
      <span className="brand-mark" aria-hidden="true">
        S
      </span>
      <span className="font-heading text-lg font-semibold tracking-tight text-foreground">
        Serviots
      </span>
    </Link>
  );
}

export function MarketingHeader() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const links = [
    { href: "/spaces", label: "Spaces" },
    { href: "/#how-it-works", label: "How it works" },
  ];

  const dashboardHref = user?.role === "admin" ? "/admin" : "/dashboard";

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/90 shadow-[0_1px_0_0_oklch(0.38_0.06_175_/_0.12)] backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:h-16 sm:px-6">
        <div className="flex items-center gap-8">
          <BrandLockup />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "min-h-11 rounded-none px-3 py-2 text-sm font-medium text-muted-foreground transition-soft hover:bg-muted hover:text-foreground",
                  pathname === link.href && "bg-muted text-foreground"
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <>
              <Button variant="ghost" size="default" asChild>
                <Link href={dashboardHref}>Dashboard</Link>
              </Button>
              <Button variant="outline" size="default" onClick={logout}>
                Sign out
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="default" asChild>
                <Link href="/login">Sign in</Link>
              </Button>
              <Button size="default" asChild>
                <Link href="/register">Get started</Link>
              </Button>
            </>
          )}
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {open ? <X /> : <Menu />}
        </Button>
      </div>

      {open ? (
        <div className="border-t border-border bg-background px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="min-h-11 rounded-none px-3 py-3 text-sm font-medium hover:bg-muted"
              >
                {link.label}
              </Link>
            ))}
            {user ? (
              <>
                <Link
                  href={dashboardHref}
                  onClick={() => setOpen(false)}
                  className="min-h-11 rounded-none px-3 py-3 text-sm font-medium hover:bg-muted"
                >
                  Dashboard
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setOpen(false);
                  }}
                  className="min-h-11 rounded-none px-3 py-3 text-left text-sm font-medium text-destructive hover:bg-destructive/10"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="min-h-11 rounded-none px-3 py-3 text-sm font-medium hover:bg-muted"
                >
                  Sign in
                </Link>
                <Button className="mt-2 h-11 w-full" asChild>
                  <Link href="/register" onClick={() => setOpen(false)}>
                    Get started
                  </Link>
                </Button>
              </>
            )}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
