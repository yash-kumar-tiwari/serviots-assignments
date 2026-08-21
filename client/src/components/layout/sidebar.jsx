"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/contexts/auth-context";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Building2,
  CalendarCheck,
  Wrench,
  LogOut,
} from "lucide-react";

const adminLinks = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/spaces", label: "Spaces", icon: Building2 },
  { href: "/admin/bookings", label: "Bookings", icon: CalendarCheck },
  { href: "/admin/maintenance", label: "Maintenance", icon: Wrench },
];

const memberLinks = [
  { href: "/dashboard", label: "My Bookings", icon: CalendarCheck },
];

export function Sidebar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const links = user?.role === "admin" ? adminLinks : memberLinks;

  return (
    <aside className="hidden lg:flex w-56 shrink-0 flex-col border-r bg-background">
      <nav className="flex-1 space-y-1 p-3">
        {links.map((link) => {
          const isActive =
            link.href === "/admin"
              ? pathname === "/admin"
              : pathname.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "flex items-center gap-3 rounded-none px-3 py-2 text-xs font-medium tracking-wider uppercase transition-colors hover:bg-muted",
                isActive && "bg-muted text-foreground"
              )}
            >
              <link.icon className="h-4 w-4 shrink-0" />
              {link.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t p-3">
        <button
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-none px-3 py-2 text-xs font-medium tracking-wider uppercase text-destructive hover:bg-destructive/10"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>
    </aside>
  );
}
