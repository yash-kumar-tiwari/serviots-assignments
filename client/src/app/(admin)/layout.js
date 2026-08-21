"use client";

import { AuthGuard } from "@/components/auth-guard";
import { AdminShell } from "@/components/layout/admin-shell";

export default function AdminLayout({ children }) {
  return (
    <AuthGuard requireAuth requiredRole="admin">
      <AdminShell>{children}</AdminShell>
    </AuthGuard>
  );
}
