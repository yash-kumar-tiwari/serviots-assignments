"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminApi } from "@/lib/api/services";
import { getErrorMessage } from "@/lib/error-messages";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState, SkeletonTable } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { AppPagination } from "@/components/shared/app-pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { format } from "date-fns";
import { CheckCircle, XCircle, CalendarCheck } from "lucide-react";
import { toast } from "sonner";

function AdminBookingsContent() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") || "all");
  const [spaceFilter, setSpaceFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const limit = 10;

  useEffect(() => {
    const s = searchParams.get("status");
    if (s) {
      setStatusFilter(s);
      setPage(1);
    }
  }, [searchParams]);

  const params = { page, limit };
  if (statusFilter !== "all") params.status = statusFilter;
  if (spaceFilter !== "all") params.space = spaceFilter;
  if (dateFrom) params.from = dateFrom;
  if (dateTo) params.to = dateTo;

  const { data, isLoading } = useQuery({
    queryKey: ["admin-bookings", params],
    queryFn: () => adminApi.bookings.list(params),
  });

  const { data: spacesData } = useQuery({
    queryKey: ["admin-spaces"],
    queryFn: () => adminApi.spaces.list(),
  });

  const bookings = data?.data?.data?.bookings || [];
  const pagination = data?.data?.data?.pagination || {};
  const totalPages = pagination.totalPages || 1;
  const spaces = spacesData?.data?.data?.spaces || [];

  const approveMutation = useMutation({
    mutationFn: (id) => adminApi.bookings.approve(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-bookings"] });
      queryClient.invalidateQueries({ queryKey: ["bookings", "my"] });
      queryClient.invalidateQueries({ queryKey: ["availability"] });
      toast.success("Booking approved");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const rejectMutation = useMutation({
    mutationFn: (id) => adminApi.bookings.reject(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-bookings"] });
      queryClient.invalidateQueries({ queryKey: ["bookings", "my"] });
      queryClient.invalidateQueries({ queryKey: ["availability"] });
      toast.success("Booking rejected");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Management"
        title="Bookings"
        description="Review requests and approve or reject pending reservations."
      />

      <div className="surface-elevated grid gap-3 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4">
        <div className="space-y-1.5">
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
        <div className="space-y-1.5">
          <Label className="text-xs">Space</Label>
          <Select
            value={spaceFilter}
            onValueChange={(v) => {
              setSpaceFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-11 w-full">
              <SelectValue placeholder="All spaces" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All spaces</SelectItem>
              {spaces.map((s) => (
                <SelectItem key={s._id} value={s._id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs">From</Label>
          <Input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            className="h-11 w-full"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs">To</Label>
          <Input
            type="date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            className="h-11 w-full"
          />
        </div>
      </div>

      {isLoading ? (
        <SkeletonTable rows={5} cols={7} />
      ) : bookings.length === 0 ? (
        <EmptyState
          title={statusFilter === "pending" ? "No pending approvals" : "No bookings found"}
          description={
            statusFilter === "pending"
              ? "You're all caught up."
              : "There are no bookings matching your filters."
          }
          icon={CalendarCheck}
        />
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-none border border-border md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Member</TableHead>
                  <TableHead>Space</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="w-[180px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {bookings.map((booking) => (
                  <TableRow key={booking._id}>
                    <TableCell className="font-medium">
                      {booking.user?.name || booking.user?.email || "Unknown"}
                    </TableCell>
                    <TableCell>{booking.space?.name || "—"}</TableCell>
                    <TableCell>
                      {booking.startAt
                        ? format(new Date(booking.startAt), "MMM d, yyyy")
                        : "—"}
                    </TableCell>
                    <TableCell>
                      {booking.startAt && booking.endAt
                        ? `${format(new Date(booking.startAt), "HH:mm")} – ${format(
                            new Date(booking.endAt),
                            "HH:mm"
                          )}`
                        : "—"}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={booking.status} />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {booking.createdAt
                        ? format(new Date(booking.createdAt), "MMM d, yyyy")
                        : "—"}
                    </TableCell>
                    <TableCell>
                      {booking.status === "pending" ? (
                        <div className="flex flex-wrap items-center gap-1">
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="outline" size="xs">
                                <CheckCircle className="size-3.5 text-success" />
                                Approve
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent className="rounded-none">
                              <AlertDialogHeader>
                                <AlertDialogTitle className="normal-case tracking-normal">
                                  Approve booking?
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  This will confirm the reservation for{" "}
                                  {booking.user?.name || "the member"}.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => approveMutation.mutate(booking._id)}
                                >
                                  Approve
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="outline" size="xs">
                                <XCircle className="size-3.5 text-destructive" />
                                Reject
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent className="rounded-none">
                              <AlertDialogHeader>
                                <AlertDialogTitle className="normal-case tracking-normal">
                                  Reject booking?
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  Reject this booking for {booking.user?.name || "the member"}?
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  className="bg-destructive text-white hover:bg-destructive/90"
                                  onClick={() => rejectMutation.mutate(booking._id)}
                                >
                                  Reject booking
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="grid gap-3 md:hidden">
            {bookings.map((booking) => (
              <article key={booking._id} className="surface-elevated space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-heading font-semibold tracking-tight">
                      {booking.space?.name || "Space"}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {booking.user?.name || booking.user?.email || "Unknown"}
                    </p>
                  </div>
                  <StatusBadge status={booking.status} />
                </div>
                <p className="text-sm text-muted-foreground">
                  {booking.startAt
                    ? `${format(new Date(booking.startAt), "MMM d, yyyy")} · ${format(
                        new Date(booking.startAt),
                        "HH:mm"
                      )} – ${format(new Date(booking.endAt), "HH:mm")}`
                    : "—"}
                </p>
                {booking.status === "pending" ? (
                  <div className="flex flex-col gap-2">
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button className="h-11 w-full">
                          <CheckCircle className="size-4 text-success" data-icon="inline-start" />
                          Approve
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent className="rounded-none">
                        <AlertDialogHeader>
                          <AlertDialogTitle className="normal-case tracking-normal">
                            Approve booking?
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            Confirm reservation for {booking.user?.name || "the member"}.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel className="h-11">Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            className="h-11"
                            onClick={() => approveMutation.mutate(booking._id)}
                          >
                            Approve
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="outline" className="h-11 w-full">
                          <XCircle className="size-4 text-destructive" data-icon="inline-start" />
                          Reject
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent className="rounded-none">
                        <AlertDialogHeader>
                          <AlertDialogTitle className="normal-case tracking-normal">
                            Reject booking?
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            Reject this booking for {booking.user?.name || "the member"}?
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel className="h-11">Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            className="h-11 bg-destructive text-white hover:bg-destructive/90"
                            onClick={() => rejectMutation.mutate(booking._id)}
                          >
                            Reject booking
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                ) : null}
              </article>
            ))}
          </div>
          <AppPagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}

export default function AdminBookingsPage() {
  return (
    <Suspense fallback={<SkeletonTable rows={5} cols={5} />}>
      <AdminBookingsContent />
    </Suspense>
  );
}
