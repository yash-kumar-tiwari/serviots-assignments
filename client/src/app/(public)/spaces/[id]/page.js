"use client";

import { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { spacesApi, bookingsApi } from "@/lib/api/services";
import { getErrorMessage } from "@/lib/error-messages";
import { useAuth } from "@/contexts/auth-context";
import { localDateTimeToISO } from "@/lib/datetime";
import { AvailabilityLegend } from "@/components/availability/availability-legend";
import { AmenitiesPanel } from "@/components/spaces/amenities-display";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Calendar } from "@/components/ui/calendar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Users,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock,
  AlertTriangle,
  CircleDot,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

/** Clickable start cells on the grid (half-open day ends at 18:00, so last start is 17:30). */
const START_SLOTS = [
  "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
  "12:00", "12:30", "13:00", "13:30", "14:00", "14:30",
  "15:00", "15:30", "16:00", "16:30", "17:00", "17:30",
];

/** End-time options include closing (18:00) as a valid end boundary. */
const END_SLOTS = [...START_SLOTS, "18:00"];
const CLOSING_TIME = "18:00";

function minutesOf(time) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function slotState(time, bookings, maintenance) {
  const t = minutesOf(time);
  for (const slot of maintenance) {
    const start = new Date(slot.startAt);
    const end = new Date(slot.endAt);
    const startMs = start.getHours() * 60 + start.getMinutes();
    const endMs = end.getHours() * 60 + end.getMinutes();
    if (t >= startMs && t < endMs) return "maintenance";
  }
  for (const slot of bookings) {
    const start = new Date(slot.startAt);
    const end = new Date(slot.endAt);
    const startMs = start.getHours() * 60 + start.getMinutes();
    const endMs = end.getHours() * 60 + end.getMinutes();
    if (t >= startMs && t < endMs) {
      return slot.status === "pending" ? "pending" : "booked";
    }
  }
  return "available";
}

const stateStyle = {
  available: "border-success/30 bg-success/5 text-foreground hover:border-success/50",
  pending: "border-warning/40 bg-warning/10 text-muted-foreground cursor-not-allowed",
  booked: "border-destructive/20 bg-destructive/5 text-muted-foreground cursor-not-allowed",
  maintenance: "border-warning/40 bg-warning/10 text-muted-foreground cursor-not-allowed",
  selected: "border-primary bg-primary text-primary-foreground",
};

const stateIcon = {
  available: CheckCircle2,
  pending: Clock,
  booked: CircleDot,
  maintenance: AlertTriangle,
};

export default function SpaceDetailPage() {
  const params = useParams();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [successOpen, setSuccessOpen] = useState(false);

  const dateStr = format(selectedDate, "yyyy-MM-dd");

  const { data: spaceData, isLoading: spaceLoading, isError: spaceError, error: spaceErr, refetch } = useQuery({
    queryKey: ["space", params.id],
    queryFn: () => spacesApi.getById(params.id).then((res) => res.data),
  });

  const { data: availData, isLoading: availLoading } = useQuery({
    queryKey: ["availability", params.id, dateStr],
    queryFn: () => spacesApi.availability(params.id, dateStr).then((res) => res.data),
  });

  const bookingMutation = useMutation({
    mutationFn: (data) => bookingsApi.create(data).then((res) => res.data),
    onSuccess: () => {
      toast.success("Booking submitted");
      setSuccessOpen(true);
      setStartTime("");
      setEndTime("");
      queryClient.invalidateQueries({ queryKey: ["availability", params.id, dateStr] });
      queryClient.invalidateQueries({ queryKey: ["bookings", "my"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const space = spaceData?.data;
  const bookings = availData?.data?.bookings || [];
  const maintenance = availData?.data?.maintenanceWindows || [];

  const slots = useMemo(
    () =>
      START_SLOTS.map((time) => ({
        time,
        state: slotState(time, bookings, maintenance),
      })),
    [bookings, maintenance]
  );

  const endTimeOptions = useMemo(() => {
    if (!startTime) return [];
    const available = new Set(
      slots.filter((s) => s.state === "available").map((s) => s.time)
    );
    return END_SLOTS.filter((t) => {
      if (t <= startTime) return false;
      if (t === CLOSING_TIME) return true;
      return available.has(t);
    });
  }, [startTime, slots]);

  const durationLabel = useMemo(() => {
    if (!startTime || !endTime) return null;
    const mins = minutesOf(endTime) - minutesOf(startTime);
    if (mins <= 0) return null;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h && m) return `${h}h ${m}m`;
    if (h) return `${h}h`;
    return `${m}m`;
  }, [startTime, endTime]);

  const handleSelectStart = (time) => {
    setStartTime(time);
    if (endTime && endTime <= time) setEndTime("");
  };

  const handleBook = () => {
    if (!startTime || !endTime) {
      toast.error("Please select start and end times.");
      return;
    }
    if (startTime >= endTime) {
      toast.error("End time must be after start time.");
      return;
    }
    bookingMutation.mutate({
      space: params.id,
      startAt: localDateTimeToISO(dateStr, startTime),
      endAt: localDateTimeToISO(dateStr, endTime),
    });
  };

  if (spaceError) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <ErrorState description={getErrorMessage(spaceErr)} onRetry={() => refetch()} />
        <div className="mt-4 text-center">
          <Button variant="outline" size="sm" asChild>
            <Link href="/spaces">Back to spaces</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 pb-28 sm:px-6 sm:py-8 lg:pb-8">
      <nav className="mb-5 text-sm text-muted-foreground" aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link
              href="/spaces"
              className="inline-flex min-h-11 items-center gap-1 hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" />
              Spaces
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="truncate text-foreground">{space?.name || "…"}</li>
        </ol>
      </nav>

      {spaceLoading ? (
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <Skeleton className="h-36 w-full" />
            <Skeleton className="h-9 w-1/2" />
            <Skeleton className="h-40 w-full" />
          </div>
          <Skeleton className="hidden h-80 w-full lg:block" />
        </div>
      ) : null}

      {space ? (
        <div className="grid gap-6 lg:grid-cols-3 lg:gap-8">
          <div className="space-y-6 lg:col-span-2">
            <div
              className={cn(
                "relative flex min-h-[9rem] flex-col justify-end overflow-hidden p-5 text-primary-foreground sm:min-h-[11rem] sm:p-6",
                space.type === "meeting_room" ? "type-visual-meeting" : "type-visual-desk"
              )}
            >
              <div className="absolute inset-0 bg-primary/15" aria-hidden="true" />
              <div className="relative z-10 space-y-2">
                <Badge className="border-0 bg-background/95 text-foreground shadow-sm">
                  {space.type.replace(/_/g, " ")}
                </Badge>
                <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
                  {space.name}
                </h1>
                <p className="flex items-center gap-1.5 text-sm opacity-90">
                  <Users className="size-4" aria-hidden="true" />
                  Capacity {space.capacity}
                </p>
              </div>
            </div>

            {space.description ? (
              <div className="surface-card p-4 sm:p-5">
                <h2 className="section-title mb-2">About</h2>
                <p className="text-sm leading-relaxed text-muted-foreground">{space.description}</p>
              </div>
            ) : null}

            {space.amenities?.length > 0 ? (
              <AmenitiesPanel amenities={space.amenities} />
            ) : null}

            <div className="surface-elevated space-y-4 p-4 sm:p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="section-title">Availability</h2>
                <AvailabilityLegend />
              </div>
              <div className="grid gap-6 md:grid-cols-[auto_1fr]">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(day) => {
                    if (!day) return;
                    setSelectedDate(day);
                    setStartTime("");
                    setEndTime("");
                  }}
                  disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                  className="mx-auto md:mx-0"
                />
                <div>
                  <p className="mb-3 text-sm text-muted-foreground">
                    {format(selectedDate, "EEEE, MMM d, yyyy")}
                    {startTime ? (
                      <span className="text-foreground">
                        {" "}
                        · start {startTime}
                        {endTime ? ` → ${endTime}` : ""}
                      </span>
                    ) : null}
                  </p>
                  {availLoading ? (
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                      {Array.from({ length: 8 }).map((_, i) => (
                        <Skeleton key={i} className="h-11 w-full" />
                      ))}
                    </div>
                  ) : (
                    <div
                      className="grid grid-cols-3 gap-2 sm:grid-cols-4"
                      role="listbox"
                      aria-label="Time slots"
                    >
                      {slots.map(({ time, state }) => {
                        const Icon = stateIcon[state];
                        const selected =
                          !!startTime &&
                          time >= startTime &&
                          (!endTime || time < endTime);
                        const disabled = state !== "available";
                        return (
                          <button
                            key={time}
                            type="button"
                            role="option"
                            aria-selected={selected}
                            disabled={disabled}
                            onClick={() => handleSelectStart(time)}
                            className={cn(
                              "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-none border px-2 py-2.5 text-xs font-medium transition-soft sm:text-sm",
                              selected ? stateStyle.selected : stateStyle[state]
                            )}
                          >
                            <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                            {time}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Desktop booking rail */}
          <aside className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
            <div className="surface-elevated space-y-4 p-5">
              <div>
                <h2 className="font-heading text-base font-semibold tracking-tight">
                  Book this space
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Tap a start slot, then choose an end time.
                </p>
              </div>

              {user?.role === "member" ? (
                <>
                  <div className="space-y-3 border border-border bg-muted/30 p-3 text-sm">
                    <div className="flex justify-between gap-2">
                      <span className="text-muted-foreground">Workspace</span>
                      <span className="text-right font-medium">{space.name}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-muted-foreground">Date</span>
                      <span className="font-medium">{format(selectedDate, "MMM d, yyyy")}</span>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="end-time">End time</Label>
                      <Select value={endTime} onValueChange={setEndTime} disabled={!startTime}>
                        <SelectTrigger id="end-time" className="h-11 w-full">
                          <SelectValue
                            placeholder={startTime ? "Select end" : "Pick a start first"}
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {endTimeOptions.map((time) => (
                            <SelectItem key={time} value={time}>
                              {time}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    {startTime ? (
                      <div className="flex justify-between gap-2">
                        <span className="text-muted-foreground">Start</span>
                        <span className="font-medium">{startTime}</span>
                      </div>
                    ) : null}
                    {durationLabel ? (
                      <div className="flex justify-between gap-2">
                        <span className="text-muted-foreground">Duration</span>
                        <span className="font-medium">{durationLabel}</span>
                      </div>
                    ) : null}
                  </div>

                  <Button
                    className="h-11 w-full"
                    size="lg"
                    onClick={handleBook}
                    disabled={bookingMutation.isPending || !startTime || !endTime}
                  >
                    <CalendarDays className="size-4" data-icon="inline-start" />
                    {bookingMutation.isPending ? "Submitting…" : "Confirm booking"}
                  </Button>
                </>
              ) : user?.role === "admin" ? (
                <p className="text-sm text-muted-foreground">
                  Admin accounts manage spaces but cannot create member bookings.
                </p>
              ) : (
                <>
                  <p className="text-sm text-muted-foreground">
                    Sign in as a member to reserve this space.
                  </p>
                  <Button className="h-11 w-full" variant="outline" asChild>
                    <Link href={`/login?redirect=${encodeURIComponent(`/spaces/${params.id}`)}`}>
                      Sign in to book
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </aside>
        </div>
      ) : null}

      {/* Mobile sticky book bar */}
      {space && user?.role === "member" ? (
        <div className="sticky-action-bar px-4 py-3 lg:hidden">
          <div className="mx-auto flex max-w-6xl flex-col gap-2">
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="truncate font-medium text-foreground">{space.name}</span>
              <span>
                {startTime || "—"}
                {endTime ? ` → ${endTime}` : ""}
                {durationLabel ? ` · ${durationLabel}` : ""}
              </span>
            </div>
            <div className="flex gap-2">
              <Select value={endTime} onValueChange={setEndTime} disabled={!startTime}>
                <SelectTrigger className="h-11 flex-1" aria-label="End time">
                  <SelectValue placeholder={startTime ? "End time" : "Pick start"} />
                </SelectTrigger>
                <SelectContent>
                  {endTimeOptions.map((time) => (
                    <SelectItem key={time} value={time}>
                      {time}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                className="h-11 min-w-[7.5rem] shrink-0"
                onClick={handleBook}
                disabled={bookingMutation.isPending || !startTime || !endTime}
              >
                {bookingMutation.isPending ? "…" : "Book"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {space && !user ? (
        <div className="sticky-action-bar px-4 py-3 lg:hidden">
          <Button className="mx-auto flex h-11 w-full max-w-6xl" asChild>
            <Link href={`/login?redirect=${encodeURIComponent(`/spaces/${params.id}`)}`}>
              Sign in to book
            </Link>
          </Button>
        </div>
      ) : null}

      <Dialog open={successOpen} onOpenChange={setSuccessOpen}>
        <DialogContent className="rounded-none">
          <DialogHeader>
            <DialogTitle className="normal-case tracking-normal">Booking submitted</DialogTitle>
            <DialogDescription>
              Your request is pending admin approval. You can track it from your dashboard.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" className="h-11" onClick={() => setSuccessOpen(false)}>
              Keep browsing
            </Button>
            <Button className="h-11" asChild>
              <Link href="/dashboard">View my bookings</Link>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
