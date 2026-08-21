const { z } = require("zod");

const MAX_BOOKING_DURATION_HOURS = 8;

const createBookingBody = z
  .object({
    space: z.string().refine((val) => {
      try { return /^[0-9a-fA-F]{24}$/.test(val); } catch { return false; }
    }, "Invalid space ID"),
    startAt: z.coerce.date({ invalid_type_error: "startAt must be a valid date" }),
    endAt: z.coerce.date({ invalid_type_error: "endAt must be a valid date" }),
  })
  .refine((data) => data.startAt < data.endAt, {
    message: "startAt must be before endAt",
    path: ["endAt"],
  })
  .refine((data) => data.startAt.getTime() > Date.now(), {
    message: "Booking must be in the future",
    path: ["startAt"],
  })
  .refine(
    (data) => {
      const diffMs = data.endAt.getTime() - data.startAt.getTime();
      const diffHours = diffMs / (1000 * 60 * 60);
      return diffHours <= MAX_BOOKING_DURATION_HOURS;
    },
    {
      message: `Booking duration cannot exceed ${MAX_BOOKING_DURATION_HOURS} hours`,
      path: ["endAt"],
    }
  );

const myBookingsQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
  status: z.enum(["pending", "approved", "rejected", "cancelled"]).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  sort: z.enum(["startAt", "-startAt", "createdAt", "-createdAt"]).default("-createdAt"),
});

const adminBookingsQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
  status: z.enum(["pending", "approved", "rejected", "cancelled"]).optional(),
  space: z.string().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  sort: z.enum(["startAt", "-startAt", "createdAt", "-createdAt"]).default("-createdAt"),
});

module.exports = { createBookingBody, myBookingsQuery, adminBookingsQuery, MAX_BOOKING_DURATION_HOURS };
