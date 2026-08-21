"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { adminApi } from "@/lib/api/services";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Building2,
  CalendarClock,
  Wrench,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

export default function AdminDashboardPage() {
  const { data: spacesData, isLoading: spacesLoading } = useQuery({
    queryKey: ["admin-spaces", "dashboard"],
    queryFn: () => adminApi.spaces.list({ limit: 100 }),
  });

  const { data: pendingData, isLoading: pendingLoading } = useQuery({
    queryKey: ["admin-bookings", "stats", "pending"],
    queryFn: () => adminApi.bookings.list({ status: "pending", limit: 5 }),
  });

  const { data: approvedData, isLoading: approvedLoading } = useQuery({
    queryKey: ["admin-bookings", "stats", "approved"],
    queryFn: () => adminApi.bookings.list({ status: "approved", limit: 1 }),
  });

  const { data: maintenanceData, isLoading: maintenanceLoading } = useQuery({
    queryKey: ["admin-maintenance", "dashboard"],
    queryFn: () => adminApi.maintenance.list({ limit: 1 }),
  });

  const spaces = spacesData?.data?.data?.spaces || [];
  const totalSpaces = spacesData?.data?.data?.pagination?.total ?? spaces.length;
  const activeSpaces = spaces.filter((s) => s.isActive).length;
  const pendingTotal = pendingData?.data?.data?.pagination?.total ?? 0;
  const pendingPreview = pendingData?.data?.data?.bookings || [];
  const approvedTotal = approvedData?.data?.data?.pagination?.total ?? 0;
  const maintenanceTotal = maintenanceData?.data?.data?.pagination?.total ?? 0;

  const loading =
    spacesLoading || pendingLoading || approvedLoading || maintenanceLoading;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Operations"
        title="Dashboard"
        description="What needs attention across your coworking operations."
      />

      <section className="surface-elevated overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-border bg-warning/10 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-warning-foreground">
              <CalendarClock className="size-5" aria-hidden="true" />
              <h2 className="font-heading text-lg font-semibold tracking-tight">
                Pending approvals
              </h2>
            </div>
            <p className="text-sm text-muted-foreground">
              {loading
                ? "Loading…"
                : pendingTotal === 0
                  ? "You're all caught up."
                  : `${pendingTotal} booking${pendingTotal === 1 ? "" : "s"} waiting for a decision.`}
            </p>
          </div>
          <Button className="h-11 w-full sm:w-auto" asChild>
            <Link href="/admin/bookings?status=pending">
              Review queue
              <ArrowRight className="size-4" data-icon="inline-end" />
            </Link>
          </Button>
        </div>
        <div className="divide-y divide-border">
          {loading ? (
            <div className="space-y-3 p-5">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ) : pendingPreview.length === 0 ? (
            <div className="flex items-center gap-2 p-5 text-sm text-muted-foreground">
              <CheckCircle2 className="size-4 text-success" />
              No pending booking requests right now.
            </div>
          ) : (
            pendingPreview.map((b) => (
              <div
                key={b._id}
                className="flex flex-col gap-1 px-5 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-medium">{b.space?.name || "Space"}</p>
                  <p className="text-muted-foreground">
                    {b.user?.name || "Member"} ·{" "}
                    {new Date(b.startAt).toLocaleString()}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          {
            title: "Active spaces",
            value: loading ? "—" : `${activeSpaces}/${totalSpaces}`,
            icon: Building2,
            href: "/admin/spaces",
          },
          {
            title: "Approved bookings",
            value: loading ? "—" : approvedTotal,
            icon: CheckCircle2,
            href: "/admin/bookings?status=approved",
          },
          {
            title: "Maintenance windows",
            value: loading ? "—" : maintenanceTotal,
            icon: Wrench,
            href: "/admin/maintenance",
          },
        ].map((stat) => (
          <Link
            key={stat.title}
            href={stat.href}
            className="surface-card block p-5 transition-colors hover:border-primary/30"
          >
            <div className="mb-3 flex items-center gap-2 text-muted-foreground">
              <stat.icon className="size-4" aria-hidden="true" />
              <span className="text-sm font-medium">{stat.title}</span>
            </div>
            <p className="font-heading text-3xl font-semibold tracking-tight">
              {stat.value}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
