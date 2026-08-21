"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { Menu, X, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/dashboard", label: "Overview" },
  { href: "/spaces", label: "Find a space" },
  { href: "/dashboard#bookings", label: "My bookings" },
];

export function MemberHeader() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/95 shadow-[0_1px_0_0_oklch(0.38_0.06_175_/_0.12)] backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <span className="brand-mark" aria-hidden="true">
              S
            </span>
            <span className="font-heading text-base font-semibold tracking-tight">Serviots</span>
          </Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Member">
            {links.map((link) => {
              const pathOnly = link.href.split("#")[0];
              const active =
                link.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname.startsWith(pathOnly) && pathOnly !== "/dashboard";
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "min-h-11 rounded-none px-3 py-2 text-sm font-medium text-muted-foreground transition-soft hover:bg-muted hover:text-foreground",
                    active && "bg-muted text-foreground"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <span className="max-w-[10rem] truncate text-sm text-muted-foreground">
            {user?.name}
          </span>
          <Button variant="outline" size="default" onClick={logout}>
            <LogOut className="size-3.5" data-icon="inline-start" />
            Sign out
          </Button>
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {open ? <X /> : <Menu />}
        </Button>
      </div>

      {open ? (
        <div className="border-t bg-background px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-1">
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
            <p className="px-3 py-2 text-sm text-muted-foreground">{user?.name}</p>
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
          </nav>
        </div>
      ) : null}
    </header>
  );
}
