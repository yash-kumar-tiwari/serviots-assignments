"use client";

import { AuthGuard } from "@/components/auth-guard";
import { MemberHeader } from "@/components/layout/member-header";

export default function MemberLayout({ children }) {
  return (
    <AuthGuard requireAuth>
      <div className="flex min-h-full flex-1 flex-col bg-muted/20 page-atmosphere">
        <MemberHeader />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>
      </div>
    </AuthGuard>
  );
}
