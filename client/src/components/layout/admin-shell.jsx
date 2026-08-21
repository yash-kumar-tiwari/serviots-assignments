"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  LayoutDashboard,
  Building2,
  CalendarCheck,
  Wrench,
  LogOut,
  Menu,
} from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/spaces", label: "Spaces", icon: Building2 },
  { href: "/admin/bookings", label: "Bookings", icon: CalendarCheck },
  { href: "/admin/maintenance", label: "Maintenance", icon: Wrench },
];

function NavLinks({ onNavigate }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-1 flex-col gap-1 p-3" aria-label="Admin">
      <p className="mb-2 px-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        Overview
      </p>
      {links.slice(0, 1).map((link) => (
        <NavItem key={link.href} link={link} pathname={pathname} onNavigate={onNavigate} />
      ))}
      <p className="mb-2 mt-4 px-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        Management
      </p>
      {links.slice(1).map((link) => (
        <NavItem key={link.href} link={link} pathname={pathname} onNavigate={onNavigate} />
      ))}
    </nav>
  );
}

function NavItem({ link, pathname, onNavigate }) {
  const isActive = link.exact
    ? pathname === link.href
    : pathname.startsWith(link.href);

  return (
    <Link
      href={link.href}
      onClick={onNavigate}
      className={cn(
        "flex min-h-11 items-center gap-3 rounded-none px-3 py-2.5 text-sm font-medium text-muted-foreground transition-soft hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
        isActive && "bg-sidebar-accent text-sidebar-accent-foreground"
      )}
    >
      <link.icon className="size-4 shrink-0" aria-hidden="true" />
      {link.label}
    </Link>
  );
}

export function AdminShell({ children }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-muted/30 page-atmosphere">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:flex">
        <div className="flex h-14 items-center gap-2.5 border-b border-sidebar-border px-4">
          <span className="brand-mark" aria-hidden="true">
            S
          </span>
          <Link href="/admin" className="font-heading text-base font-semibold tracking-tight">
            Serviots Admin
          </Link>
        </div>
        <NavLinks />
        <div className="border-t border-sidebar-border p-3">
          <p className="mb-2 truncate px-3 text-xs text-muted-foreground">{user?.email}</p>
          <button
            type="button"
            onClick={logout}
            className="flex min-h-11 w-full items-center gap-3 rounded-none px-3 py-2.5 text-sm font-medium text-destructive hover:bg-destructive/10"
          >
            <LogOut className="size-4" />
            Sign out
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background/95 px-4 shadow-[0_1px_0_0_oklch(0.38_0.06_175_/_0.12)] backdrop-blur lg:px-6">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open navigation">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 rounded-none p-0">
              <SheetHeader className="border-b px-4 py-3 text-left">
                <SheetTitle className="flex items-center gap-2 normal-case tracking-normal">
                  <span className="brand-mark" aria-hidden="true">
                    S
                  </span>
                  Serviots Admin
                </SheetTitle>
              </SheetHeader>
              <NavLinks onNavigate={() => setOpen(false)} />
              <div className="border-t p-3">
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setOpen(false);
                  }}
                  className="flex min-h-11 w-full items-center gap-3 rounded-none px-3 py-2.5 text-sm font-medium text-destructive hover:bg-destructive/10"
                >
                  <LogOut className="size-4" />
                  Sign out
                </button>
              </div>
            </SheetContent>
          </Sheet>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{user?.name}</p>
            <p className="truncate text-xs text-muted-foreground">Workspace operations</p>
          </div>
          <Button variant="outline" size="default" asChild className="hidden sm:inline-flex">
            <Link href="/spaces">View spaces</Link>
          </Button>
        </header>
        <main className="flex-1 overflow-auto p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
