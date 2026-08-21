"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { bookingsApi } from "@/lib/api/services";
import { getErrorMessage } from "@/lib/error-messages";
import { useAuth } from "@/contexts/auth-context";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState, SkeletonTable } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { AppPagination } from "@/components/shared/app-pagination";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CalendarCheck, Eye, Search } from "lucide-react";

function canCancel(booking) {
  return (
    (booking.status === "pending" || booking.status === "approved") &&
    new Date(booking.startAt) > new Date()
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("all");
  const [detailsBooking, setDetailsBooking] = useState(null);

  const listParams = { page, limit: 10 };
  if (statusFilter !== "all") listParams.status = statusFilter;

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["bookings", "my", listParams],
    queryFn: () => bookingsApi.my(listParams).then((r) => r.data.data),
  });

  const { data: upcomingData } = useQuery({
    queryKey: ["bookings", "my", "upcoming-preview"],
    queryFn: () =>
      bookingsApi.my({ limit: 20, sort: "startAt" }).then((r) => r.data.data),
  });

  const cancelMutation = useMutation({
    mutationFn: (id) => bookingsApi.cancel(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings", "my"] });
      toast.success("Booking cancelled");
      setDetailsBooking(null);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const bookings = data?.bookings || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 };

  const nextBooking = useMemo(() => {
    const now = Date.now();
    const candidates = (upcomingData?.bookings || [])
      .filter(
        (b) =>
          (b.status === "approved" || b.status === "pending") &&
          new Date(b.startAt).getTime() > now
      )
      .sort((a, b) => new Date(a.startAt) - new Date(b.startAt));
    return candidates[0] || null;
  }, [upcomingData]);

  const pendingCount = useMemo(
    () => (upcomingData?.bookings || []).filter((b) => b.status === "pending").length,
    [upcomingData]
  );

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Member"
        title={`${greeting}, ${user?.name?.split(" ")[0] || "there"}`}
        description="Find your next workspace and keep track of upcoming bookings."
        action={
          <Button className="h-11 w-full sm:w-auto" asChild>
            <Link href="/spaces">
              <Search className="size-4" data-icon="inline-start" />
              Find a space
            </Link>
          </Button>
        }
      />

      {nextBooking ? (
        <section className="surface-elevated overflow-hidden" aria-labelledby="next-booking">
          <div className="border-b border-primary/15 bg-accent/50 px-4 py-3 sm:px-6">
            <p id="next-booking" className="eyebrow">
              Next booking
            </p>
          </div>
          <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:justify-between sm:p-6">
            <div className="space-y-2">
              <h2 className="font-heading text-xl font-semibold tracking-tight">
                {nextBooking.space?.name || "Space"}
              </h2>
              <p className="text-sm text-muted-foreground">
                {format(new Date(nextBooking.startAt), "EEEE, MMM d")} ·{" "}
                {format(new Date(nextBooking.startAt), "HH:mm")} –{" "}
                {format(new Date(nextBooking.endAt), "HH:mm")}
              </p>
              <StatusBadge status={nextBooking.status} />
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap">
              <Button
                variant="outline"
                className="h-11 w-full sm:w-auto"
                onClick={() => setDetailsBooking(nextBooking)}
              >
                View booking
              </Button>
              {canCancel(nextBooking) ? (
                <ConfirmDialog
                  trigger={
                    <Button variant="destructive" className="h-11 w-full sm:w-auto">
                      Cancel
                    </Button>
                  }
                  title="Cancel this booking?"
                  description="This cannot be undone. The time slot will become available again."
                  confirmLabel="Cancel booking"
                  variant="destructive"
                  pending={cancelMutation.isPending}
                  onConfirm={() => cancelMutation.mutate(nextBooking._id)}
                />
              ) : null}
            </div>
          </div>
          {pendingCount > 0 ? (
            <p className="border-t border-border px-4 py-3 text-sm text-muted-foreground sm:px-6">
              You also have {pendingCount} pending request{pendingCount === 1 ? "" : "s"} awaiting
              approval.
            </p>
          ) : null}
        </section>
      ) : (
        <section>
          <EmptyState
            icon={CalendarCheck}
            title="No upcoming bookings"
            description="You haven't reserved a workspace yet."
            action={
              <Button className="h-11 w-full" asChild>
                <Link href="/spaces">Explore spaces</Link>
              </Button>
            }
          />
        </section>
      )}

      <section id="bookings" className="scroll-mt-24 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="section-title">My bookings</h2>
            <p className="muted-text">Filter and manage your reservations.</p>
          </div>
          <div className="w-full space-y-1.5 sm:w-44">
            <Label className="text-xs">Status</Label>
            <Select
              value={statusFilter}
              onValueChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-11 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {isLoading ? <SkeletonTable rows={5} cols={5} /> : null}

        {error ? (
          <ErrorState description={getErrorMessage(error)} onRetry={() => refetch()} />
        ) : null}

        {!isLoading && !error && bookings.length === 0 ? (
          <EmptyState
            icon={CalendarCheck}
            title="No bookings found"
            description="Try another filter or book a new workspace."
            action={
              <Button variant="outline" asChild>
                <Link href="/spaces">Explore spaces</Link>
              </Button>
            }
          />
        ) : null}

        {!isLoading && !error && bookings.length > 0 ? (
          <>
            <div className="hidden overflow-x-auto rounded-none border border-border md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Space</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bookings.map((booking) => (
                    <TableRow key={booking._id}>
                      <TableCell className="font-medium">
                        {booking.space?.name || "—"}
                      </TableCell>
                      <TableCell>{format(new Date(booking.startAt), "MMM d, yyyy")}</TableCell>
                      <TableCell>
                        {format(new Date(booking.startAt), "HH:mm")} –{" "}
                        {format(new Date(booking.endAt), "HH:mm")}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={booking.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDetailsBooking(booking)}
                        >
                          <Eye className="size-4" data-icon="inline-start" />
                          View
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="grid gap-3 md:hidden">
              {bookings.map((booking) => (
                <article
                  key={booking._id}
                  className="surface-card relative space-y-3 overflow-hidden p-4 before:absolute before:inset-y-0 before:left-0 before:w-1 before:bg-primary/40"
                >
                  <div className="flex items-start justify-between gap-2 pl-2">
                    <h3 className="font-heading font-semibold tracking-tight">
                      {booking.space?.name || "Space"}
                    </h3>
                    <StatusBadge status={booking.status} />
                  </div>
                  <p className="pl-2 text-sm text-muted-foreground">
                    {format(new Date(booking.startAt), "MMM d, yyyy")} ·{" "}
                    {format(new Date(booking.startAt), "HH:mm")} –{" "}
                    {format(new Date(booking.endAt), "HH:mm")}
                  </p>
                  <div className="flex flex-col gap-2 pl-2">
                    <Button
                      variant="outline"
                      className="h-11 w-full"
                      onClick={() => setDetailsBooking(booking)}
                    >
                      View details
                    </Button>
                    {canCancel(booking) ? (
                      <ConfirmDialog
                        trigger={
                          <Button variant="destructive" className="h-11 w-full">
                            Cancel booking
                          </Button>
                        }
                        title="Cancel this booking?"
                        description="This cannot be undone."
                        confirmLabel="Cancel booking"
                        variant="destructive"
                        pending={cancelMutation.isPending}
                        onConfirm={() => cancelMutation.mutate(booking._id)}
                      />
                    ) : null}
                  </div>
                </article>
              ))}
            </div>

            <AppPagination
              page={pagination.page || page}
              totalPages={pagination.totalPages || 1}
              onPageChange={setPage}
            />
          </>
        ) : null}
      </section>

      <Dialog open={!!detailsBooking} onOpenChange={(o) => !o && setDetailsBooking(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Booking details</DialogTitle>
            <DialogDescription>
              {detailsBooking?.space?.name || "Workspace reservation"}
            </DialogDescription>
          </DialogHeader>
          {detailsBooking ? (
            <div className="space-y-3 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Status</span>
                <StatusBadge status={detailsBooking.status} />
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Date</span>
                <span>{format(new Date(detailsBooking.startAt), "MMM d, yyyy")}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Time</span>
                <span>
                  {format(new Date(detailsBooking.startAt), "HH:mm")} –{" "}
                  {format(new Date(detailsBooking.endAt), "HH:mm")}
                </span>
              </div>
              {canCancel(detailsBooking) ? (
                <ConfirmDialog
                  trigger={
                    <Button variant="destructive" className="mt-2 w-full">
                      Cancel booking
                    </Button>
                  }
                  title="Cancel this booking?"
                  description="This cannot be undone."
                  confirmLabel="Cancel booking"
                  variant="destructive"
                  pending={cancelMutation.isPending}
                  onConfirm={() => cancelMutation.mutate(detailsBooking._id)}
                />
              ) : null}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
