"use client";

import { QueryProvider } from "@/components/providers";
import { AuthProvider } from "@/contexts/auth-context";
import { ToastProvider } from "@/components/toast-provider";

export function Providers({ children }) {
  return (
    <QueryProvider>
      <AuthProvider>
        <ToastProvider />
        {children}
      </AuthProvider>
    </QueryProvider>
  );
}
