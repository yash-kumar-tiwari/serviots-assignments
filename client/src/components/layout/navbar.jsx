"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { LogOut, LayoutDashboard, Menu, X } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const publicLinks = [
  { href: "/", label: "Home" },
  { href: "/spaces", label: "Spaces" },
];

export function Navbar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="text-sm font-bold tracking-widest uppercase">
            Serviots
          </Link>
          <nav className="hidden md:flex items-center gap-1">
            {publicLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "px-3 py-1.5 text-xs font-medium tracking-wider uppercase transition-colors hover:bg-muted",
                  pathname === link.href && "bg-muted text-foreground"
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="hidden md:flex items-center gap-2">
          {user ? (
            <>
              <Link
                href={user.role === "admin" ? "/admin" : "/dashboard"}
                className="px-3 py-1.5 text-xs font-medium tracking-wider uppercase hover:bg-muted"
              >
                <LayoutDashboard className="mr-1 inline h-3.5 w-3.5" />
                Dashboard
              </Link>
              <Button variant="ghost" size="xs" onClick={logout}>
                <LogOut className="mr-1 h-3.5 w-3.5" />
                Logout
              </Button>
            </>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost" size="xs">Sign In</Button>
              </Link>
              <Link href="/register">
                <Button size="xs">Sign Up</Button>
              </Link>
            </>
          )}
        </div>

        <button
          className="md:hidden p-2"
          onClick={() => setMobileOpen(!mobileOpen)}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t bg-background px-4 pb-4 pt-2 space-y-1">
          {publicLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "block px-3 py-2 text-xs font-medium tracking-wider uppercase rounded hover:bg-muted",
                pathname === link.href && "bg-muted"
              )}
            >
              {link.label}
            </Link>
          ))}
          {user ? (
            <>
              <Link
                href={user.role === "admin" ? "/admin" : "/dashboard"}
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2 text-xs font-medium tracking-wider uppercase rounded hover:bg-muted"
              >
                Dashboard
              </Link>
              <button
                onClick={() => { logout(); setMobileOpen(false); }}
                className="block w-full text-left px-3 py-2 text-xs font-medium tracking-wider uppercase rounded hover:bg-muted text-destructive"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link href="/login" onClick={() => setMobileOpen(false)} className="block px-3 py-2 text-xs font-medium tracking-wider uppercase rounded hover:bg-muted">
                Sign In
              </Link>
              <Link href="/register" onClick={() => setMobileOpen(false)} className="block px-3 py-2 text-xs font-medium tracking-wider uppercase rounded hover:bg-muted">
                Sign Up
              </Link>
            </>
          )}
        </div>
      )}
    </header>
  );
}
