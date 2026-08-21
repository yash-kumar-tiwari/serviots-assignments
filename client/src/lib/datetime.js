import { format } from "date-fns";

/**
 * Build an ISO timestamp from a local calendar date string (yyyy-MM-dd)
 * and a local wall-clock time string (HH:mm).
 */
export function localDateTimeToISO(dateStr, timeStr) {
  const [year, month, day] = dateStr.split("-").map(Number);
  const [hours, minutes] = timeStr.split(":").map(Number);
  return new Date(year, month - 1, day, hours, minutes, 0, 0).toISOString();
}

/** Minutes since local midnight for an ISO/Date value. */
export function localMinutesOfDay(value) {
  const d = value instanceof Date ? value : new Date(value);
  return d.getHours() * 60 + d.getMinutes();
}

export function formatBookingDate(value) {
  return format(new Date(value), "MMM d, yyyy");
}

export function formatBookingTime(value) {
  return format(new Date(value), "HH:mm");
}

export function formatBookingDateTime(value) {
  return format(new Date(value), "MMM d, yyyy HH:mm");
}

/**
 * Allow only same-app relative paths for post-login redirects.
 * Rejects protocol-relative URLs and absolute URLs.
 */
export function safeRedirectPath(redirect, fallback = "/dashboard") {
  if (!redirect || typeof redirect !== "string") return fallback;
  if (!redirect.startsWith("/")) return fallback;
  if (redirect.startsWith("//")) return fallback;
  if (redirect.includes("://")) return fallback;
  return redirect;
}
